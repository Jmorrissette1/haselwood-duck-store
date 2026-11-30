"use client";

import { useEffect, useMemo } from "react";
import { Color, Float32BufferAttribute, PlaneGeometry } from "three";
import BaseCamp, { CAMP_OBSTACLES } from "./BaseCamp";
import Lookout, { LOOKOUT_OBSTACLES } from "./Lookout";
import CliffFace, { VALLEY_FLOOR_Y } from "./CliffFace";
import { getCliffEdgeX } from "./worldBounds";
import River, {
	BRIDGE,
	BRIDGE_OBSTACLES,
	getRiverDistance,
	getRiverTerrainHeight,
	isOnBridge,
} from "./River";

type Point2 = [number, number];
type Point3 = [number, number, number];

// Connected routes starting at base camp.
const TRAILS: Point2[][] = [
	// Main route from base camp.
	[
		[0, 26],
		[13, 24],
		[27, 15],
		[30, 0],
		[25, -17],
		[12, -20],
		[0, -26],
	],

	// Western forest route.
	[
		[0, 26],
		[-15, 23],
		[-28, 10],
		[-26, -5],
		[-18, -20],
		[0, -26],
	],

	// Connecting trail through the middle.
	[
		[-26, -5],
		[-12, 0],
		[0, 9],
		[14, 12],
		[27, 15],
	],

	// Hidden clearing.
	[
		[-18, -20],
		[-30, -24],
		[-40, -15],
	],

	// New branch to the cliff lookout.
	[
		[25, -17],
		[33, -16],
		[39, -18],
		[44, -20],
	],
	// Western expansion: loop back through the hidden clearing.
	[
		[-28, 10],
		[-48, 8],
		[-69, 8],
		[-72, -15],
		[-61, -31],
		[-40, -15],
	],
];

const CLEARINGS: Point3[] = [
	[0, 26, 9], // Base camp
	[25, -17, 7], // Trail junction
	[-40, -15, 6], // Hidden clearing
	[44, -20, 6], // Cliff lookout
];

// Shared by the landscape, Jeep, camera, and collectibles.
// Smooth transition between two values.
function smoothStep(start: number, end: number, value: number) {
	const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
	return t * t * (3 - 2 * t);
}

// A steep drop behind the lookout fence.
// The fence is at Z = -25; the drop starts beyond it.
function cliffDepth(x: number, z: number) {
	const leftBlend = smoothStep(7, 17, x);
	const rightBlend = 1 - smoothStep(33, 43, x);
	const dropBlend = smoothStep(26, 31, -z);

	return 13 * leftBlend * rightBlend * dropBlend;
}

function getTerrainHeight(x: number, z: number) {
	if (x > getCliffEdgeX(z)) {
		return VALLEY_FLOOR_Y;
	}

	const rollingGround = Math.sin(x * 0.065) * Math.cos(z * 0.06) * 1.2;

	const easternHill = 6.5 * Math.exp(-((x - 25) ** 2 + (z + 17) ** 2) / 280);

	const westernHill = 4 * Math.exp(-((x + 27) ** 2 + (z - 3) ** 2) / 240);

	const campBlend = 1 - Math.exp(-(x * x + (z - 26) ** 2) / 120);

	const originalHeight =
		(rollingGround + easternHill + westernHill) * campBlend;

	return getRiverTerrainHeight(x, z, originalHeight);
}

// Driving and collectibles follow the bridge deck when above it.
export function getGroundHeight(x: number, z: number) {
	if (isOnBridge(x, z)) {
		return BRIDGE.height;
	}

	return getTerrainHeight(x, z);
}

// Keep the Jeep and its front wheels away from the drop.
// The valley is scenery for this first version.
export function canDriveAt(x: number, z: number) {
	const padding = 2.2;

	return (
		cliffDepth(x, z) < 0.15 &&
		cliffDepth(x + padding, z) < 0.15 &&
		cliffDepth(x - padding, z) < 0.15 &&
		cliffDepth(x, z + padding) < 0.15 &&
		cliffDepth(x, z - padding) < 0.15
	);
}

function distanceToSegment(x: number, z: number, start: Point2, end: Point2) {
	const dx = end[0] - start[0];
	const dz = end[1] - start[1];
	const lengthSquared = dx * dx + dz * dz;

	const t = Math.max(
		0,
		Math.min(
			1,
			((x - start[0]) * dx + (z - start[1]) * dz) /
				Math.max(lengthSquared, 0.001),
		),
	);

	return Math.hypot(x - (start[0] + dx * t), z - (start[1] + dz * t));
}

export function isOnTrail(x: number, z: number) {
	if (
		CLEARINGS.some(([cx, cz, radius]) => Math.hypot(x - cx, z - cz) < radius)
	) {
		return true;
	}

	return TRAILS.some((trail) =>
		trail.some((point, index) => {
			if (index === 0) return false;
			return distanceToSegment(x, z, trail[index - 1], point) < 4.5;
		}),
	);
}

// X, Z, radius. Used for both drawing and collision checks.
export const ROCKS: Point3[] = [
	[12, 22, 1.6],
	[-23, 9, 1.8],
	[22, -13, 2],
	[-8, -28, 1.3],
	[8, 5, 2.8],
	[-10, -6, 2.2],
];

export const OBSTACLES: Point3[] = [
	...ROCKS,
	...CAMP_OBSTACLES,
	...LOOKOUT_OBSTACLES,
	...BRIDGE_OBSTACLES,
];

// X, Z, scale. Keep the main trails free of tree trunks.
const TREE_CANDIDATES: Point3[] = [
	...Array.from({ length: 32 }, (_, index): Point3 => {
		const angle = (index / 32) * Math.PI * 2;
		const radius = 39 + (index % 3) * 5;

		return [
			Math.cos(angle) * radius,
			Math.sin(angle) * radius,
			0.9 + (index % 4) * 0.15,
		];
	}),
	[-10, 10, 1.2],
	[-3, 15, 1],
	[6, -10, 1.3],
	[14, -5, 1.1],
	// Trees around the new western loop.
	[-53, 20, 1.2],
	[-70, 22, 0.9],
	[-78, -3, 1.3],
	[-71, -31, 0.95],
	[-53, -39, 1.25],
	[-50, -6, 1.05],
];

export const TREES: Point3[] = TREE_CANDIDATES.filter(
	([x, z]) => !isOnTrail(x, z) && getRiverDistance(x, z) > 9,
);

export default function Terrain() {
	const geometry = useMemo(() => {
		const ground = new PlaneGeometry(180, 180, 144, 144);
		ground.rotateX(-Math.PI / 2);

		const positions = ground.getAttribute("position");
		const colors = new Float32Array(positions.count * 3);
		const color = new Color();

		for (let index = 0; index < positions.count; index++) {
			const originalX = positions.getX(index);
			const z = positions.getZ(index);

			// Each row now stretches from the western side to the cliff rim.
			const edgeX = getCliffEdgeX(z);
			const progress = (originalX + 90) / 180;

			// Clamp to prevent rounding from placing a vertex beyond the rim.
			const x = Math.min(edgeX, -120 + progress * (edgeX + 120));

			positions.setX(index, x);
			positions.setY(index, getTerrainHeight(x, z));

			color.set(isOnTrail(x, z) ? "#cba36b" : "#839d60");

			color.multiplyScalar(0.97 + Math.sin(x * 0.4 + z * 0.3) * 0.03);

			colors[index * 3] = color.r;
			colors[index * 3 + 1] = color.g;
			colors[index * 3 + 2] = color.b;
		}

		ground.setAttribute("color", new Float32BufferAttribute(colors, 3));

		ground.computeVertexNormals();
		ground.computeBoundingSphere();

		return ground;
	}, []);

	useEffect(() => {
		return () => geometry.dispose();
	}, [geometry]);

	return (
		<group>
			{/* Hills and paths are part of the same surface. */}
			<mesh receiveShadow>
				<primitive object={geometry} attach="geometry" />
				<meshStandardMaterial vertexColors roughness={1} flatShading />
				{/* Rock wall connecting the rim to the valley. */}
				<CliffFace groundHeight={getGroundHeight} />

				{/* Lower ground beneath and beyond the upper landscape. */}
				<mesh
					rotation={[-Math.PI / 2, 0, 0]}
					position={[0, VALLEY_FLOOR_Y, 0]}
					receiveShadow
				>
					<planeGeometry args={[180, 180]} />
					<meshStandardMaterial color="#6f8855" roughness={1} />
				</mesh>
			</mesh>

			{ROCKS.map(([x, z, radius], index) => (
				<mesh
					key={`rock-${index}`}
					position={[x, getGroundHeight(x, z) + radius * 0.55, z]}
					scale={[radius, radius * 0.8, radius]}
					rotation={[0.2, index * 0.7, 0.15]}
					castShadow
					receiveShadow
				>
					<dodecahedronGeometry args={[1, 0]} />
					<meshStandardMaterial color="#7a8177" flatShading />
				</mesh>
			))}

			{TREES.map(([x, z, scale], index) => (
				<group
					key={`tree-${index}`}
					name={`world-tree-${index}`}
					position={[x, getGroundHeight(x, z), z]}
					scale={scale}
				>
					<mesh position={[0, 1.1, 0]} castShadow>
						<boxGeometry args={[0.65, 2.2, 0.65]} />
						<meshStandardMaterial color="#71513b" />
					</mesh>

					<mesh position={[0, 3, 0]} castShadow>
						<coneGeometry args={[2, 4, 7]} />
						<meshStandardMaterial color="#365f43" flatShading />
					</mesh>

					<mesh position={[0, 4.7, 0]} castShadow>
						<coneGeometry args={[1.45, 3.2, 7]} />
						<meshStandardMaterial color="#47774c" flatShading />
					</mesh>
				</group>
			))}

			<River />
			<BaseCamp groundHeight={getGroundHeight} />
			<Lookout groundHeight={getGroundHeight} />
		</group>
	);
}

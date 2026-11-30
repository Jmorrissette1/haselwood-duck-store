"use client";

import { useEffect, useMemo } from "react";
import { Shape, ShapeGeometry } from "three";

const RIVER_START_Z = -16;
const RIVER_END_Z = 85;
const RIVER_HALF_WIDTH = 4.5;
const WATER_Y = -0.45;
const BANK_HEIGHT = 0.9;

export const BRIDGE = {
	x: -58,
	z: 8,
	length: 16,
	width: 9,
	height: BANK_HEIGHT + 0.08,
};

function getRiverX(z: number) {
	return BRIDGE.x + Math.sin((z - BRIDGE.z) * 0.04) * 3.5;
}

export function getRiverDistance(x: number, z: number) {
	const sampleZ = Math.max(RIVER_START_Z, Math.min(RIVER_END_Z, z));

	return Math.hypot(x - getRiverX(sampleZ), z - sampleZ);
}

export function isOnBridge(x: number, z: number) {
	return (
		Math.abs(x - BRIDGE.x) <= BRIDGE.length / 2 &&
		Math.abs(z - BRIDGE.z) <= BRIDGE.width / 2
	);
}

// Carve the channel and blend its banks into the existing hills.
export function getRiverTerrainHeight(
	x: number,
	z: number,
	originalHeight: number,
) {
	const distance = getRiverDistance(x, z);
	const bedHeight = -1.8;

	if (distance <= 3) return bedHeight;

	if (distance < 6) {
		const progress = (distance - 3) / 3;

		return bedHeight + progress * (BANK_HEIGHT - bedHeight);
	}

	if (distance <= 10) return BANK_HEIGHT;

	if (distance < 17) {
		const t = (distance - 10) / 7;
		const blend = t * t * (3 - 2 * t);

		return BANK_HEIGHT + (originalHeight - BANK_HEIGHT) * blend;
	}

	return originalHeight;
}

// Leave clearance for the Jeep between the bridge rails.
export function isRiverBlocked(x: number, z: number) {
	const clearance = 1.8;

	const safeCrossing =
		Math.abs(x - BRIDGE.x) <= BRIDGE.length / 2 &&
		Math.abs(z - BRIDGE.z) <= BRIDGE.width / 2 - clearance;

	return getRiverDistance(x, z) < RIVER_HALF_WIDTH + clearance && !safeCrossing;
}

// Collision points along both wooden railings.
export const BRIDGE_OBSTACLES: [number, number, number][] = [-1, 1].flatMap(
	(side) =>
		Array.from({ length: 9 }, (_, index): [number, number, number] => [
			BRIDGE.x - BRIDGE.length / 2 + index * (BRIDGE.length / 8),
			BRIDGE.z + side * (BRIDGE.width / 2),
			0.2,
		]),
);

export default function River() {
	const geometry = useMemo(() => {
		const outline = new Shape();
		const steps = 80;

		outline.moveTo(getRiverX(RIVER_START_Z) - RIVER_HALF_WIDTH, -RIVER_START_Z);

		// Western bank.
		for (let index = 1; index <= steps; index++) {
			const z = RIVER_START_Z + (index / steps) * (RIVER_END_Z - RIVER_START_Z);

			outline.lineTo(getRiverX(z) - RIVER_HALF_WIDTH, -z);
		}

		// Rounded southern end.
		outline.absarc(
			getRiverX(RIVER_END_Z),
			-RIVER_END_Z,
			RIVER_HALF_WIDTH,
			Math.PI,
			Math.PI * 2,
			false,
		);

		// Eastern bank.
		for (let index = steps - 1; index >= 0; index--) {
			const z = RIVER_START_Z + (index / steps) * (RIVER_END_Z - RIVER_START_Z);

			outline.lineTo(getRiverX(z) + RIVER_HALF_WIDTH, -z);
		}

		// Rounded head of the river.
		outline.absarc(
			getRiverX(RIVER_START_Z),
			-RIVER_START_Z,
			RIVER_HALF_WIDTH,
			0,
			Math.PI,
			false,
		);

		outline.closePath();

		const water = new ShapeGeometry(outline, 8);
		water.rotateX(-Math.PI / 2);

		return water;
	}, []);

	useEffect(() => {
		return () => geometry.dispose();
	}, [geometry]);

	return (
		<group>
			<mesh position={[0, WATER_Y, 0]} receiveShadow>
				<primitive object={geometry} attach="geometry" />
				<meshStandardMaterial color="#4d969f" roughness={0.55} flatShading />
			</mesh>

			<group position={[BRIDGE.x, BRIDGE.height, BRIDGE.z]}>
				{/* Wooden deck: the top of each plank is at bridge height. */}
				{Array.from({ length: 16 }, (_, index) => (
					<mesh
						key={`plank-${index}`}
						position={[
							-BRIDGE.length / 2 + (index + 0.5) * (BRIDGE.length / 16),
							-0.12,
							0,
						]}
						castShadow
						receiveShadow
					>
						<boxGeometry
							args={[BRIDGE.length / 16 - 0.04, 0.24, BRIDGE.width]}
						/>
						<meshStandardMaterial
							color={index % 2 === 0 ? "#9d764f" : "#916c46"}
							roughness={1}
						/>
					</mesh>
				))}

				{/* Support beams underneath the deck. */}
				{[-1, 1].map((side) => (
					<mesh key={`beam-${side}`} position={[0, -0.38, side * 3]} castShadow>
						<boxGeometry args={[BRIDGE.length, 0.3, 0.4]} />
						<meshStandardMaterial color="#63462f" roughness={1} />
					</mesh>
				))}

				{/* Side rails and posts. */}
				{[-1, 1].map((side) => (
					<group
						key={`rail-${side}`}
						position={[0, 0, side * (BRIDGE.width / 2)]}
					>
						<mesh position={[0, 0.95, 0]} castShadow>
							<boxGeometry args={[BRIDGE.length, 0.18, 0.18]} />
							<meshStandardMaterial color="#795536" roughness={1} />
						</mesh>

						{[-0.5, -0.25, 0, 0.25, 0.5].map((fraction) => (
							<mesh
								key={fraction}
								position={[fraction * BRIDGE.length, 0.5, 0]}
								castShadow
							>
								<boxGeometry args={[0.32, 1.2, 0.32]} />
								<meshStandardMaterial color="#795536" roughness={1} />
							</mesh>
						))}
					</group>
				))}
			</group>
		</group>
	);
}

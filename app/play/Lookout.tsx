"use client";

import { Quaternion, Vector3 } from "three";
import { getCliffEdgeX } from "./worldBounds";

type Point3 = [number, number, number];

export const LOOKOUT_DUCK: [number, number] = [44, -20];

const FENCE_Z = [-26, -22, -18, -14];

// Collision points follow the same curve as the visible fence.
export const LOOKOUT_OBSTACLES: Point3[] = [
	...Array.from({ length: 13 }, (_, index): Point3 => {
		const z = -26 + index;
		return [getCliffEdgeX(z) - 1.3, z, 0.3];
	}),
	[43, -25, 1.5], // Bench
	[39, -24, 0.35], // Breakable flagpole
];

// Connect two fence posts, accounting for the hillside's slope.
function Rail({ start, end }: { start: Point3; end: Point3 }) {
	const from = new Vector3(...start);
	const to = new Vector3(...end);

	const direction = to.clone().sub(from);
	const length = direction.length();

	const rotation = new Quaternion().setFromUnitVectors(
		new Vector3(1, 0, 0),
		direction.normalize(),
	);

	const midpoint = from.add(to).multiplyScalar(0.5);

	return (
		<mesh position={midpoint} quaternion={rotation} castShadow receiveShadow>
			<boxGeometry args={[length, 0.18, 0.2]} />
			<meshStandardMaterial color="#a67b50" roughness={1} />
		</mesh>
	);
}

export default function Lookout({
	groundHeight,
}: {
	groundHeight: (x: number, z: number) => number;
}) {
	const posts: Point3[] = FENCE_Z.map((z): Point3 => {
		const x = getCliffEdgeX(z) - 1.3;
		return [x, groundHeight(x, z), z];
	});

	return (
		<group>
			{/* Fence posts sit just inside the cliff edge. */}
			{posts.map(([x, y, z], index) => (
				<mesh key={`post-${index}`} position={[x, y + 0.8, z]} castShadow>
					<boxGeometry args={[0.3, 1.6, 0.3]} />
					<meshStandardMaterial color="#715039" roughness={1} />
				</mesh>
			))}

			{/* Two rails between each pair of posts. */}
			{posts
				.slice(1)
				.map((post, index) =>
					[0.6, 1.3].map((height) => (
						<Rail
							key={`rail-${index}-${height}`}
							start={[
								posts[index][0],
								posts[index][1] + height,
								posts[index][2],
							]}
							end={[post[0], post[1] + height, post[2]]}
						/>
					)),
				)}

			{/* Bench faces toward the valley. */}
			<group
				position={[43, groundHeight(43, -25), -25]}
				rotation={[0, -Math.PI / 2, 0]}
			>
				{[-0.9, 0.9].map((x) => (
					<mesh key={x} position={[x, 0.35, 0]} castShadow>
						<boxGeometry args={[0.25, 0.7, 0.65]} />
						<meshStandardMaterial color="#60432f" />
					</mesh>
				))}

				<mesh position={[0, 0.75, 0]} castShadow receiveShadow>
					<boxGeometry args={[2.7, 0.18, 0.85]} />
					<meshStandardMaterial color="#b88a57" roughness={1} />
				</mesh>

				<mesh position={[0, 1.2, 0.37]} castShadow>
					<boxGeometry args={[2.7, 0.65, 0.15]} />
					<meshStandardMaterial color="#a87949" roughness={1} />
				</mesh>
			</group>

			{/* Keep this name so the knock-down code still finds the flag. */}
			<group name="lookout-flag" position={[39, groundHeight(39, -24), -24]}>
				<mesh position={[0, 2.7, 0]} castShadow>
					<cylinderGeometry args={[0.09, 0.14, 5.4, 8]} />
					<meshStandardMaterial color="#70513a" roughness={1} />
				</mesh>

				<mesh position={[1, 4.6, 0]} castShadow>
					<boxGeometry args={[2, 1.1, 0.06]} />
					<meshStandardMaterial color="#e9bc37" roughness={1} />
				</mesh>

				<mesh position={[1, 4.6, 0]}>
					<boxGeometry args={[0.3, 1.12, 0.08]} />
					<meshStandardMaterial color="#473d2b" />
				</mesh>

				<mesh position={[0, 5.45, 0]} castShadow>
					<sphereGeometry args={[0.17, 8, 6]} />
					<meshStandardMaterial color="#d4b16a" flatShading />
				</mesh>
			</group>
		</group>
	);
}

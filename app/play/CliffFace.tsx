"use client";

import { useEffect, useMemo } from "react";
import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { getCliffEdgeX } from "./worldBounds";

// The forest floor below the cliff.
export const VALLEY_FLOOR_Y = -11;

export default function CliffFace({
	groundHeight,
}: {
	groundHeight: (x: number, z: number) => number;
}) {
	const geometry = useMemo(() => {
		const segments = 144;
		const layers = 5;
		const stride = layers + 1;

		const positions: number[] = [];
		const colors: number[] = [];
		const indices: number[] = [];

		const upperColor = new Color("#9b9b92");
		const lowerColor = new Color("#696c64");

		for (let index = 0; index <= segments; index++) {
			const z = -90 + (index / segments) * 180;
			const edgeX = getCliffEdgeX(z);
			const topY = groundHeight(edgeX, z);

			for (let layer = 0; layer <= layers; layer++) {
				const depth = layer / layers;

				// Keep the top and bottom attached to the terrain.
				const envelope =
					layer === 0 || layer === layers ? 0 : Math.sin(depth * Math.PI);

				// Broad stone columns with slightly wandering vertical cracks.
				const columnPhase =
					z * 1.05 +
					Math.sin(z * 0.18) * 0.7 +
					Math.sin(depth * 3 + z * 0.14) * 0.16;

				const slab = Math.pow((Math.cos(columnPhase) + 1) / 2, 0.6);

				// Small ledges interrupt the columns at different heights.
				const ledge = (layer % 2 === 0 ? 0.18 : -0.08) * slab;

				const bulge = envelope * (0.15 + slab * 1.45 + ledge);

				const heightVariation =
					envelope * Math.sin(z * 0.4 + layer * 1.8) * 0.38;
				positions.push(
					edgeX + depth * 1.2 + bulge,
					topY + (VALLEY_FLOOR_Y - topY) * depth + heightVariation,
					z,
				);

				// Repeatable stone variation: no random changes on reload.
				const shade =
					0.64 + slab * 0.32 + Math.sin(z * 2.1 + layer * 1.9) * 0.035;

				const stoneColor = upperColor
					.clone()
					.lerp(lowerColor, depth)
					.multiplyScalar(shade);

				colors.push(stoneColor.r, stoneColor.g, stoneColor.b);

				if (index < segments && layer < layers) {
					const a = index * stride + layer;
					const b = a + 1;
					const c = a + stride;
					const d = c + 1;

					// Alternate the diagonals for less uniform rock facets.
					if ((index + layer) % 2 === 0) {
						indices.push(a, c, b, c, d, b);
					} else {
						indices.push(a, c, d, a, d, b);
					}
				}
			}
		}

		const cliff = new BufferGeometry();

		cliff.setAttribute("position", new Float32BufferAttribute(positions, 3));

		cliff.setAttribute("color", new Float32BufferAttribute(colors, 3));

		cliff.setIndex(indices);
		cliff.computeVertexNormals();
		cliff.computeBoundingSphere();

		return cliff;
	}, [groundHeight]);

	useEffect(() => {
		return () => geometry.dispose();
	}, [geometry]);

	return (
		<mesh receiveShadow>
			<primitive object={geometry} attach="geometry" />
			<meshStandardMaterial vertexColors roughness={1} flatShading />
		</mesh>
	);
}

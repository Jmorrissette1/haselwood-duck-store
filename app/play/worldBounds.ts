// The eastern edge of the upper terrain.
// It curves outward near the planned lookout.
export function getCliffEdgeX(z: number): number {
	const bluff = 10 * Math.exp(-((z + 20) ** 2) / 169);
	const irregularity = Math.sin(z * 0.35) * 0.6;

	return 42 + bluff + irregularity;
}

// Leave enough room for the whole Jeep before reaching the edge.
export function canDriveAt(x: number, z: number): boolean {
	const padding = 2.2;

	return (
		x + padding < getCliffEdgeX(z) &&
		x + padding < getCliffEdgeX(z - padding) &&
		x + padding < getCliffEdgeX(z + padding)
	);
}

// Extend the current play area 24 units west.
export function isInsideWorld(x: number, z: number): boolean {
	const nearestCenterX = Math.max(-24, Math.min(0, x));

	return Math.hypot(x - nearestCenterX, z) <= 57;
}

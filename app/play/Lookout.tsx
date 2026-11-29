"use client";

type Point3 = [number, number, number];

// One of the eight ducks will live beside the lookout.
export const LOOKOUT_DUCK: [number, number] = [25, -18];

// Collision boundaries for the fence, bench, and flagpole.
export const LOOKOUT_OBSTACLES: Point3[] = [
  [21, -25, 0.3],
  [23, -25, 0.3],
  [25, -25, 0.3],
  [27, -25, 0.3],
  [29, -25, 0.3],
  [29, -20, 1.5],
  [20, -20, 0.35],
];

export default function Lookout({
  groundHeight,
}: {
  groundHeight: (x: number, z: number) => number;
}) {
  const postPositions = [21, 25, 29];

  // A level fence with posts extending down to the hillside.
  const fenceTop =
    Math.max(...postPositions.map((x) => groundHeight(x, -25))) + 1.6;

  return (
    <group>
      {/* Fence posts */}
      {postPositions.map((x) => {
        const ground = groundHeight(x, -25);
        const height = fenceTop - ground;

        return (
          <mesh
            key={x}
            position={[x, ground + height / 2, -25]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.3, height, 0.3]} />
            <meshStandardMaterial color="#715039" roughness={1} />
          </mesh>
        );
      })}

      {/* Two horizontal fence rails */}
      {[0.25, 0.85].map((offset) => (
        <mesh
          key={offset}
          position={[25, fenceTop - offset, -25]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[8.3, 0.18, 0.2]} />
          <meshStandardMaterial color="#a67b50" roughness={1} />
        </mesh>
      ))}

      {/* Bench */}
      <group position={[29, groundHeight(29, -20), -20]}>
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

      {/* Tall flag: a landmark visible while approaching the hill */}
      <group name="lookout-flag" position={[20, groundHeight(20, -20), -20]}>
        <mesh position={[0, 2.7, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.14, 5.4, 8]} />
          <meshStandardMaterial color="#70513a" roughness={1} />
        </mesh>

        <mesh position={[1, 4.6, 0]} castShadow>
          <boxGeometry args={[2, 1.1, 0.06]} />
          <meshStandardMaterial color="#e9bc37" roughness={1} />
        </mesh>

        {/* A contrasting stripe gives the flag a recognizable pattern */}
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

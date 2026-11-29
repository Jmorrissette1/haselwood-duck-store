"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, Mesh, MeshStandardMaterial } from "three";
import { TREES, getGroundHeight } from "./World";

const PUFF_COUNT = 8;
const DURATION = 1.0;

export default function TreeDust({
  brokenTrees,
}: {
  brokenTrees: RefObject<Set<number>>;
}) {
  const groups = useRef(new Map<number, Group>());
  const ages = useRef(new Map<number, number>());

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    TREES.forEach(([, , scale], index) => {
      const group = groups.current.get(index);
      if (!group) return;

      // Restarting exploration makes the effect available again.
      if (!brokenTrees.current.has(index)) {
        ages.current.delete(index);
        group.visible = false;
        return;
      }

      const age = Math.min(DURATION, (ages.current.get(index) ?? 0) + dt);

      ages.current.set(index, age);

      if (age >= DURATION) {
        group.visible = false;
        return;
      }

      group.visible = true;

      const progress = age / DURATION;

      group.children.forEach((child, puffIndex) => {
        if (!(child instanceof Mesh)) return;
        if (!(child.material instanceof MeshStandardMaterial)) return;

        const angle = (puffIndex / PUFF_COUNT) * Math.PI * 2;
        const spread = (0.2 + progress * 2) * scale;

        child.position.set(
          Math.cos(angle) * spread,
          0.2 + progress * 0.9,
          Math.sin(angle) * spread,
        );

        child.scale.setScalar(1 + progress * 1.6);
        child.material.opacity = (1 - progress) * 0.7;
      });
    });
  });

  return (
    <group>
      {TREES.map(([x, z, scale], index) => {
        // Only create effects for breakable trees.
        if (scale > 1) return null;

        return (
          <group
            key={index}
            position={[x, getGroundHeight(x, z) + 0.1, z]}
            visible={false}
            ref={(group) => {
              if (group) {
                groups.current.set(index, group);
              } else {
                groups.current.delete(index);
              }
            }}
          >
            {Array.from({ length: PUFF_COUNT }, (_, puffIndex) => (
              <mesh key={puffIndex}>
                <sphereGeometry args={[0.42, 6, 4]} />
                <meshStandardMaterial
                  color="#d6bd91"
                  transparent
                  opacity={0}
                  depthWrite={false}
                  roughness={1}
                  flatShading
                />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

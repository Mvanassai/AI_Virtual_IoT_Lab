import React, { Component, Suspense, useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

interface ErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ModelErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const LoadedGLB: React.FC<{ modelPath: string; lowDetail?: boolean }> = ({
  modelPath,
  lowDetail = false,
}) => {
  const gltf = useGLTF(modelPath);

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = !lowDetail;
        mesh.receiveShadow = !lowDetail;
      }
    });
    return clone;
  }, [gltf.scene, lowDetail]);

  useEffect(() => {
    return () => {
      clonedScene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
    };
  }, [clonedScene]);

  return <primitive object={clonedScene} />;
};

const LoadingPlaceholder: React.FC = () => (
  <mesh position={[0, 0.12, 0]}>
    <boxGeometry args={[0.6, 0.12, 0.4]} />
    <meshStandardMaterial color="#93C5FD" wireframe />
  </mesh>
);

interface GLBModelLoaderProps {
  modelPath: string;
  fallback: React.ReactNode;
  lowDetail?: boolean;
}

export const GLBModelLoader: React.FC<GLBModelLoaderProps> = ({
  modelPath,
  fallback,
  lowDetail = false,
}) => {
  return (
    <ModelErrorBoundary fallback={fallback}>
      <Suspense fallback={<LoadingPlaceholder />}>
        <LoadedGLB modelPath={modelPath} lowDetail={lowDetail} />
      </Suspense>
    </ModelErrorBoundary>
  );
};

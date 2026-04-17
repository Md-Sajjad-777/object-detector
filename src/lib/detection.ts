import * as cocoSsd from '@tensorflow-models/coco-ssd';
import * as tf from '@tensorflow/tfjs';

let model: cocoSsd.ObjectDetection | null = null;

export const loadModel = async () => {
  if (model) return model;
  
  await tf.ready();
  // Prefer WebGL for better performance
  if (tf.getBackend() !== 'webgl') {
    try {
      await tf.setBackend('webgl');
    } catch (e) {
      console.warn("WebGL not available, falling back to CPU/WASM");
    }
  }

  model = await cocoSsd.load({
    base: 'lite_mobilenet_v2' 
  });
  return model;
};

export const detectObjects = async (element: HTMLVideoElement | HTMLImageElement) => {
  if (!model) {
    model = await loadModel();
  }
  // Lower threshold slightly to 0.4 for better sensitivity in diverse lighting
  return await model.detect(element, 10, 0.4);
};

export interface DetectionResult {
  bbox: [number, number, number, number];
  class: string;
  score: number;
}

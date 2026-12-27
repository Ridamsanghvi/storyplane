import { useEffect, useRef } from 'react';
import {
  buildGradedPlaneBuffer,
  ImageCache,
  loadImageCached,
  renderFullStory,
} from '../canvasRenderer';
import { getCanvasDimensions } from '../presets';
import { PhotoSlot, StoryTemplate } from '../types';

interface TemplateThumbProps {
  template: StoryTemplate;
  imageCacheRef: React.MutableRefObject<ImageCache>;
}

const THUMB_SCALE = 0.18;

export function TemplateThumb({ template, imageCacheRef }: TemplateThumbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dims = getCanvasDimensions(template.defaultRatio || '9:16');

  useEffect(() => {
    let cancelled = false;
    const urls = new Set<string>([template.defaultSampleSrc]);
    if (template.plane.planeBgImage) urls.add(template.plane.planeBgImage);
    template.stickers.forEach((s) => urls.add(s.src));

    Promise.allSettled(
      Array.from(urls).map((u) => loadImageCached(u, imageCacheRef.current))
    ).then(() => {
      if (cancelled || !canvasRef.current) return;

      const renderThumb = () => {
        if (cancelled || !canvasRef.current) return;
        const sampleSlot: PhotoSlot = {
          id: 'thumb',
          src: template.defaultSampleSrc,
          label: 'Sample',
          zoom: 1,
          offsetX: 0,
          offsetY: 0,
          rotation: 0,
          skewX: 0,
          skewY: 0,
          cropRatio: 'slot',
          gradePreset: template.gradePreset,
          grade: { ...template.photoGrade },
          visible: true,
          locked: false,
        };

        const { canvas: plane } = buildGradedPlaneBuffer(
          template.layout,
          template.plane,
          [sampleSlot],
          imageCacheRef.current,
          THUMB_SCALE,
          dims.height
        );

        renderFullStory(
          canvasRef.current,
          plane,
          [],
          template.stickers,
          template.texts,
          template.musicWidget,
          imageCacheRef.current,
          null,
          false,
          THUMB_SCALE,
          dims.height
        );
      };

      window.setTimeout(renderThumb, 16);
    });

    return () => {
      cancelled = true;
    };
  }, [template, imageCacheRef, dims.height]);

  return (
    <canvas
      ref={canvasRef}
      width={Math.round(dims.width * THUMB_SCALE)}
      height={Math.round(dims.height * THUMB_SCALE)}
      aria-hidden="true"
    />
  );
}

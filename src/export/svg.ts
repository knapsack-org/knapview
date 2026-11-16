import { SURFACE } from '@/domain/colors';
import { download } from './csv';

export interface SvgSize {
  width: number;
  height: number;
}

export function svgSize(svg: SVGSVGElement): SvgSize {
  const vb = svg.viewBox?.baseVal;
  if (vb && vb.width > 0 && vb.height > 0) return { width: vb.width, height: vb.height };
  const r = svg.getBoundingClientRect();
  return { width: r.width || 640, height: r.height || 360 };
}

/**
 * Standalone SVG document for a chart. Charts only use presentation attributes and system fonts
 * (no CSS classes), so the clone renders the same outside the page.
 */
export function serializeSvg(svg: SVGSVGElement): string {
  const { width, height } = svgSize(svg);
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.removeAttribute('class');
  clone.removeAttribute('style');
  const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bg.setAttribute('width', String(width));
  bg.setAttribute('height', String(height));
  bg.setAttribute('fill', SURFACE);
  clone.insertBefore(bg, clone.firstChild);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
}

export function downloadSvg(svg: SVGSVGElement, fileName: string): void {
  download(new Blob([serializeSvg(svg)], { type: 'image/svg+xml;charset=utf-8' }), fileName);
}

'use client';

import NextImage, { ImageProps as NextImageProps } from 'next/image';
import { useMemo } from 'react';

interface SmartImageProps extends Omit<NextImageProps, 'src'> {
  src: string;
}

/**
 * Smart Image component that automatically uses <img> for SVG files
 * and next/image for other image types.
 * 
 * This is necessary because Next.js Image optimization doesn't work well with SVG files from Cloudinary.
 */
export default function SmartImage({ src, ...props }: SmartImageProps) {
  const isSvg = useMemo(() => {
    if (!src) return false;
    const lowerSrc = src.toLowerCase();
    // Check if URL contains .svg (common patterns)
    // - Ends with .svg
    // - Contains .svg in path
    // - Has format parameter indicating SVG
    return (
      lowerSrc.includes('.svg') ||
      lowerSrc.includes('format=svg') ||
      lowerSrc.includes('f_svg') ||
      lowerSrc.endsWith('svg')
    );
  }, [src]);

  // For SVG files, use regular <img> tag
  if (isSvg) {
    const { fill, width, height, ...imgProps } = props;
    
    // Handle fill prop by using absolute positioning
    if (fill) {
      return (
        <img
          src={src}
          alt={props.alt || ''}
          className={props.className}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: (props.objectFit as React.CSSProperties['objectFit']) || 'cover',
            ...props.style,
          }}
        />
      );
    }
    
    // Handle width/height props
    return (
      <img
        src={src}
        alt={props.alt || ''}
        width={width}
        height={height}
        className={props.className}
        style={props.style}
      />
    );
  }

  // For non-SVG files, use next/image
  return <NextImage src={src} {...props} />;
}


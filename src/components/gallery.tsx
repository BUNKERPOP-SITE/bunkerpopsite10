'use client';
import Image from 'next/image';
import { useState } from 'react';
export function Gallery({
  images,
  name,
  photoAlts,
}: {
  images: string[];
  name: string;
  photoAlts?: string[];
}) {
  const [selected, setSelected] = useState(0);
  return (
    <div className="gallery">
      <div className="gallery-main">
        <Image
          src={images[selected]}
          alt={photoAlts?.[selected] ?? `${name} — imagem ${selected + 1}`}
          width={850}
          height={960}
          priority
          sizes="(max-width: 800px) 100vw, 55vw"
        />
      </div>
      {images.length > 1 && (
        <div className="thumbnails" aria-label="Imagens do produto">
          {images.map((src, index) => (
            <button
              key={src}
              aria-label={`Ver imagem ${index + 1}`}
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
            >
              <Image src={src} alt="" width={80} height={90} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// components/Gallery/ImageCard.js
import React from "react";

export default function ImageCard({ image, onDelete, onDownload }) {
  return (
    <div className="image-card">
      <img src={image.url} alt={image.name} />
      <div className="image-actions">
        <button onClick={onDownload}>Download</button>
        <button onClick={onDelete} className="danger">Delete</button>
      </div>
      <small>{image.name}</small>
    </div>
  );
}

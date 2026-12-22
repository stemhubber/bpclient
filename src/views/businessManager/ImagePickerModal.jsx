// components/Gallery/ImagePickerModal.js
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { getUserImages } from "../../services/GalleryController";
import "./styles/ImagePickerModal.css";

export default function ImagePickerModal({ userId, onClose, onSelect }) {
  const [images, setImages] = useState([]);

  useEffect(() => {
    getUserImages(userId).then(setImages);
  }, [userId]);

  return createPortal(
    <div className="image-picker-backdrop" onClick={onClose}>
      <div className="image-picker-modal" onClick={(e) => e.stopPropagation()}>
        <h3>Select an Image</h3>
        <div className="image-grid">
          {images.map((img) => (
            <img
              key={img.name}
              src={img.url}
              alt={img.name}
              className="image-thumb"
              onClick={() => {
                onSelect(img.url);
                onClose();
              }}
            />
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}

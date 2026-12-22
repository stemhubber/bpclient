// components/Gallery/Gallery.js
import React, { useEffect, useState } from "react";
import { getUserImages, deleteImage, downloadImage, uploadMultipleImages } from "../../services/GalleryController";
import UploadForm from "./UploadForm";
import ImageCard from "./ImageCard";

export default function Gallery({ userId }) {
  const [images, setImages] = useState([]);

  const loadImages = async () => {
    const imgs = await getUserImages(userId);
    setImages(imgs);
  };

  useEffect(() => {
    if (userId) loadImages();
  }, [userId]);

  const handleUpload = async (files) => {
  await uploadMultipleImages(files, userId);
  loadImages();
};


  const handleDelete = async (imageName) => {
    await deleteImage(userId, imageName);
    loadImages();
  };

  const handleDownload = async (url) => {
    await downloadImage(url);
  };

  return (
    <div className="gallery-container">
      <h2>Your Uploaded Images</h2>
      <UploadForm onUpload={handleUpload} />
      <div className="image-grid">
        {images.map((img) => (
          <ImageCard
            key={img.name}
            image={img}
            onDelete={() => handleDelete(img.name)}
            onDownload={() => handleDownload(img.url)}
          />
        ))}
      </div>
    </div>
  );
}

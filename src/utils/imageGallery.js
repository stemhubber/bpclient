// utils/imageGallery.js
import React from "react";
import { createRoot } from "react-dom/client";
import ImagePickerModal from "../views/businessManager/ImagePickerModal";
import Gallery from "../views/businessManager/Gallery";

export const openImageGallery = (userId) => {
  return new Promise((resolve) => {
    const container = document.createElement("div");
    document.body.appendChild(container);

    const root = createRoot(container);

    const handleClose = () => {
      root.unmount();
      container.remove();
    };

    root.render(
      <Gallery userId={userId} />
    );
  });
};

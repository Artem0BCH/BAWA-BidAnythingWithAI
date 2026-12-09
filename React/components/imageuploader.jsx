// React Imports (Stuff we didn't make)
import { useState } from "react";

function ImageUploader({ images, setImages }) {
    const [error, setError] = useState("");
    // check the selected images before adding them
    function handleImageChange(event) {
        const selectedImages = Array.from(event.target.files);
        const availableSlots = 10 - images.length;
        const validImages = [];
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif",
        ];
        let validationError = "";

        for (const image of selectedImages) {
            if (!allowedTypes.includes(image.type)) {
                validationError = "Use JPG, PNG, WEBP or GIF images.";
                continue;
            }
            if (image.size > 5 * 1024 * 1024) {
                validationError = "Images cannot be larger than 5 MB.";
                continue;
            }
            validImages.push(image);
        }
        if (validImages.length > availableSlots) {
            validationError = "You can only add 10 images.";
        }
        setError(validationError);
        // add only the images that fit in the remaining slots
        setImages([...images, ...validImages.slice(0, availableSlots)]);
        event.target.value = "";
    }
    // remove an image from the selected files
    function removeImage(index) {
        const updatedImages = images.filter(
            (image, imageIndex) => imageIndex !== index,
        );
        setImages(updatedImages);
        setError("");
    }
    return (
        <div id="ImageUploadDiv">
            <label htmlFor="AddImagesOfGood">
                Add images {images.length}/10 *
            </label>
            <input
                type="file"
                id="AddImagesOfGood"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                onChange={handleImageChange}
            />
            {images.length > 0 && (
                <ul>
                    {images.map((image, index) => (
                        <li key={`${image.name}-${index}`}>
                            {image.name}
                            <button
                                type="button"
                                onClick={() => removeImage(index)}
                            >
                                Remove
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {error && <p role="alert">{error}</p>}
        </div>
    );
}

export default ImageUploader;

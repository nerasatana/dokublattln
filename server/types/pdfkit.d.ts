// pdfkit methods that @types/pdfkit leaves out: opening an image once to measure and then draw it.
declare namespace PDFKit.Mixins {
  interface OpenedImage {
    width: number;
    height: number;
    /** EXIF orientation (1–8); above 4 width and height are swapped. */
    orientation: number;
  }

  interface PDFImage {
    openImage(src: ImageSrc): OpenedImage;
    image(src: OpenedImage, x?: number, y?: number, options?: ImageOption): this;
  }
}

declare namespace PDFKit {
  interface PDFOutline {
    /** pageNumber: 0-based page the item points to (default: the current page). */
    addItem(title: string, options?: { expanded?: boolean; pageNumber?: number }): PDFOutline;
  }
}

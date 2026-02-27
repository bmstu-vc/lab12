export async function readImageFile(file: File): Promise<{ base64: string; contentType: string | undefined }> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Не удалось обработать файл."));
        return;
      }

      const payload = reader.result.split(",", 2)[1];
      if (!payload) {
        reject(new Error("Не удалось обработать файл."));
        return;
      }

      resolve({
        base64: payload,
        contentType: file.type || undefined,
      });
    };

    reader.onerror = () => {
      reject(new Error("Не удалось прочитать файл."));
    };

    reader.readAsDataURL(file);
  });
}

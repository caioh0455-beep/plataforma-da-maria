export function compressImage(file, maxSize = 2000, quality = 0.88) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Esse arquivo não é uma imagem'))
      return
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Não consegui ler a imagem'))
    reader.onload = () => {
      const image = new Image()
      image.onerror = () => reject(new Error('Não consegui abrir a imagem'))
      image.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(image.width * scale))
        canvas.height = Math.max(1, Math.round(image.height * scale))
        const context = canvas.getContext('2d')
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      image.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

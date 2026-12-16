# Invitación – Promoción 2026

Invitación animada para la graduación de la promoción 2026 de **Desarrollo de Sistemas de Información** del **IESP La Salle – Urubamba**.

- Sobre que se abre y la carta sale y crece hacia el invitado
- Ambientación 3D con [Three.js](https://threejs.org/): luces doradas, confeti metálico, birretes lanzados al aire, "2026" de brillo dorado, carrusel de fotos y fuegos artificiales
- Marcha original y efectos de sonido generados con Web Audio
- Responsive: celular (vertical y horizontal), tablet y computadora

## Ver la invitación

Es un sitio estático: abre `index.html` desde un servidor web (por ejemplo, XAMPP en `http://localhost/invitacion/` o GitHub Pages). Necesita internet para cargar Three.js y las tipografías.

## Personalizar

- **Música propia:** guarda una canción como `assets/audio/musica.mp3` y reemplaza a la marcha.
- **Fotos:** `assets/img/foto1.jpg` … `foto7.jpg` (versiones mejoradas). Las originales están en `assets/img/original/`.
- **Títulos de las fotos:** lista `CAPTIONS` en `js/main.js`.
- **Ir directo a una escena:** agrega `#escena-1` … `#escena-6` a la dirección.

# VESPER — Publicación de la entrega final

El frontend conserva el historial de [Go-tei/vesper](https://github.com/Go-tei/vesper). Los cambios de la evaluación final se revisan en una rama de integración con destino a `main`. El backend se prepara como proyecto Git independiente para publicarse en `Go-tei/vesper-backend` cuando el titular disponga de acceso.

1. Verifica los resultados de ambos repositorios con los comandos del README y la [guía de despliegue](despliegue.md).
2. En el frontend publica la rama de integración y revisa su pull request antes de incorporarla a `main`.
3. Si el repositorio público del backend aún no existe, crea uno vacío en GitHub y publica la rama de ese proyecto. Usa la URL confirmada de ese repositorio.
4. Una vez publicada cada rama, revisa que archivos privados, configuraciones locales y credenciales queden fuera de ambos repositorios.
5. Ejecuta el despliegue Cloudflare, Render y Supabase según la guía y verifica cada servicio antes de entregar enlaces al docente.

Los ZIP se distribuyen por separado. Cada uno permite reconstruir su parte del proyecto sin depender de un enlace de descarga de GitHub.

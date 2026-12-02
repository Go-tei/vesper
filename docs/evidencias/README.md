# Evidencias de VESPER

La carpeta [final](final/) contiene las capturas de la evaluación final, los recorridos reproducidos y los resúmenes de Jasmine/Karma y Maven. El informe describe las comprobaciones y sus límites. [Cobertura y testing](../cobertura-testing.md)

Las capturas y logs directamente en este directorio, excepto las capturas de administración y WebKit de la entrega final, documentan la entrega parcial de noviembre de 2026. Los resultados de aquella versión corresponden al commit histórico. [Historial de la entrega parcial](https://github.com/Go-tei/vesper/tree/f25ae0d6fc82d53c378752b7f45e13a9d8742cd9/docs/evidencias)

La comprobación adicional con el perfil `prod` usó HTTPS local, el usuario PostgreSQL de ejecución y WebKit con emulación de iPhone 13. La cookie de renovación se emitió con `HttpOnly`, `Secure` y `SameSite=Lax`, se rotó al recargar y se rechazó el origen ajeno. [Sesión HTTPS](final/webkit-sesion-https.json) · [Permisos PostgreSQL](final/postgresql-permisos.txt) · [Reenvío de Pages Functions](final/pages-proxy.txt)

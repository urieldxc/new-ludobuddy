# Spec 001: Tareas

Estado: borrador para tu revisión. Se ejecutan después del hito 0. Cada tarea sigue TDD (rojo, verde, refactor) y termina con una entrada en `DIARIO.md`. Los criterios (CA) y reglas (R) son los de `specs/001-autenticacion-roles/spec.md`.

- [x] T1: migración con `perfiles` (rol, estado, academia, datos personales), `tutores` y funciones `rol_actual()` y `academia_actual()`. Cubre R2, R3. Hecho si las tablas existen y los tipos se regeneran.
- [x] T2: dominio: validación del registro (campos obligatorios, mayoría de edad en 18, tutor y consentimiento si es menor, contraseña de 8 o más). Cubre CA1, CA4, R5. Hecho si los tests de `src/domain` pasan.
- [x] T3: trigger de alta: al registrarse en Auth se crea el perfil en estado "pendiente" y solo con rol Dean, profesor o alumno (nunca Rector). Cubre CA1, CA7. Hecho si un intento de rol Rector falla.
- [ ] T4: RLS de `perfiles` y `tutores` según la matriz de la spec: Dean solo su academia, alumno solo lo propio, profesor sin acceso directo (vista con solo nombre). Cubre CA3, CA6. Hecho si las pruebas negativas con usuarios de cada rol pasan. (Políticas hechas; la vista del profesor queda para la spec 002/003, cuando existan las clases.)
- [x] T5: RPC `aprobar_cuenta` y `rechazar_cuenta` (motivo opcional): jerarquía Rector a Deans y Dean a profesores y alumnos; el Dean verifica el consentimiento antes de aprobar un menor. Cubre CA2, CA3, R2, R6. Hecho si cada rol solo puede aprobar lo suyo.
- [x] T6: RPC `desactivar_cuenta` y `reactivar_cuenta`, que conservan el historial. Cubre R4. Hecho si una cuenta desactivada no puede iniciar sesión.
- [x] T7: script de instalación del primer Rector (una sola vez, fuera del autoregistro). Cubre CA7. Hecho si ejecutarlo dos veces no crea otro Rector.
- [ ] T8: configurar Supabase Auth: correo y contraseña, mínimo 8, sesión de 30 días, plantillas de recuperación en español. Cubre R1, R5. Hecho si recuperar la contraseña llega al correo.
- [x] T9: pantallas: registro (con datos del tutor si es menor), inicio de sesión, recuperar contraseña, y bandeja de solicitudes pendientes para Dean y Rector, con error genérico en credenciales incorrectas. Cubre CA1, CA2, CA5, HU1 a HU5. Hecho si el recorrido por rol funciona en móvil y escritorio.
- [x] T10: rutas protegidas por rol y estado (pendiente, rechazado o desactivado no entran). Cubre CA2, CA5. Hecho si cada rol llega solo a su pantalla.
- [ ] T11: pruebas de integración con usuarios Rector, Dean A, Dean B, profesor y alumno; limpieza de datos de prueba. Hecho si todos los CA de la spec tienen una prueba.
- [x] T12: imagen de perfil (R7): bucket privado `avatares` de Storage (JPEG, PNG o WebP, máximo 2 MB, una imagen por usuario en su carpeta) con políticas (solo el dueño escribe; leen el dueño, su academia y el Rector), componente de avatar con iniciales por defecto y subida, cambio y borrado desde "Mi perfil", con recorte cuadrado y reducción en el navegador. Hecho cuando cualquier rol sube, cambia y quita su imagen y un usuario de otra academia no la ve. Las imágenes de otras personas en listas quedan para más adelante: por ahora se ven en la cabecera y en "Mi perfil".

# Spec 001: Autenticación, roles y permisos

Estado: cerrada, pendiente de tu revisión. Deriva de `specs/000-vision` (RN7, RN8, RN9, RN10, RN16, RN17). Sin tecnología.

## Objetivo

Que cada persona acceda a la app con su propia cuenta, que las cuentas nuevas pasen por aprobación jerárquica y que cada rol vea y haga solo lo que le corresponde.

## Historias de usuario

- HU1: como persona nueva, quiero registrarme eligiendo mi rol (Dean, profesor o alumno) y mi academia para que me aprueben y poder usar la app. El Rector nunca se autoregistra (CA7).
- HU2: como Dean, quiero ver y aprobar o rechazar las solicitudes de profesores y alumnos de mi academia.
- HU3: como Rector, quiero aprobar o rechazar las solicitudes de Deans y ver todas las academias.
- HU4: como usuario aprobado, quiero iniciar y cerrar sesión y recuperar mi contraseña.
- HU5: como alumno menor de 18 años, quiero que mi registro incluya los datos y el consentimiento de mi tutor.
- HU6: como Dean, quiero dar de alta alumnos subiendo un CSV (RN17). El formato se detalla en la spec 002.

## Permisos por rol

| Acción                                            | Rector                    | Dean                                   | Profesor                            | Alumno                              |
| ------------------------------------------------- | ------------------------- | -------------------------------------- | ----------------------------------- | ----------------------------------- |
| Ver datos de todas las academias                  | sí                        | solo la suya                           | solo sus clases                     | solo lo propio                      |
| Aprobar cuentas                                   | Deans                     | profesores y alumnos de su academia    | no                                  | no                                  |
| Crear y editar academias                          | sí                        | no                                     | no                                  | no                                  |
| Gestionar clases, horarios y suscripciones        | sí                        | su academia                            | no                                  | no                                  |
| Pasar lista y corregir dentro del plazo           | no                        | sí (su academia, en cualquier momento) | sus clases (titular o sustituto)    | no                                  |
| Corregir una lista fuera de plazo (auditado)      | sí                        | su academia                            | no                                  | no                                  |
| Avisar de que no irá y apuntarse a recuperaciones | no                        | no                                     | no                                  | sí (propias sesiones y su academia) |
| Conceder o ajustar recuperables (auditado)        | sí                        | su academia                            | no                                  | no                                  |
| Registrar invitados a clase de prueba             | sí                        | su academia                            | no                                  | no                                  |
| Editar Ludosport+ y federado por periodo          | sí                        | su academia                            | no                                  | no                                  |
| Ver dashboard anual                               | todas                     | su academia                            | no                                  | su propia asistencia                |
| Exportar CSV/PDF                                  | todo, todas las academias | todo, su academia                      | nombre y asistencia de sus sesiones | no                                  |

El detalle funcional de cada acción se especifica en las specs 002 a 007; aquí solo se fija quién puede hacer qué.

## Criterios de aceptación

- CA1 (registro): dado un visitante, cuando completa nombre, correo, teléfono, contraseña, fecha de nacimiento, rol y academia, entonces su cuenta queda "pendiente" y no puede entrar a la app hasta que se apruebe.
- CA2 (aprobación): dado un Dean con una solicitud pendiente de su academia, cuando la aprueba, entonces la persona puede iniciar sesión; si la rechaza, no puede y se le informa.
- CA3 (ámbito): dado un Dean, cuando intenta ver o aprobar a alguien de otra academia, entonces el sistema se lo impide.
- CA4 (menores): dado un alumno menor de 18 años, cuando se registra, entonces se le exigen nombre y contacto del tutor y el consentimiento, y sin ellos el registro no se completa.
- CA5 (login): dado un usuario aprobado, cuando introduce credenciales correctas, entonces accede a la pantalla de su rol; si son incorrectas, recibe un error genérico sin revelar qué dato falló.
- CA6 (privacidad): dado un profesor, cuando consulta alumnos, entonces nunca ve de ellos fecha de nacimiento, correo, teléfono ni datos del tutor (RN16). La única excepción es el contacto del tutor de un invitado menor, que él mismo anota (spec 003, R9).
- CA7 (rector inicial): dado un sistema recién instalado, cuando se crea el primer Rector, entonces solo se puede hacer una vez y fuera del autoregistro público.

## Reglas específicas

- R1: el acceso es con correo y contraseña; la contraseña se recupera con un enlace enviado al correo (HU4).
- R2: una solicitud rechazada muestra un motivo opcional y la persona puede volver a solicitar con el mismo correo.
- R3: el tutor de un menor no tiene cuenta; solo se guardan su nombre, su contacto y el consentimiento (CA4).
- R5: la contraseña tiene un mínimo de 8 caracteres; la sesión se mantiene abierta en el dispositivo hasta 30 días sin uso.
- R6: el alumno menor declara los datos del tutor y que cuenta con su consentimiento al registrarse; el Dean lo verifica antes de aprobar la solicitud.
- R7: todos los usuarios, de cualquier rol, pueden añadir, cambiar y quitar una imagen de perfil, que se muestra en un círculo (avatar) como en cualquier otra app; sin imagen se muestran las iniciales. Cada persona gestiona solo la suya. Formatos JPEG, PNG o WebP; la app la recorta en cuadrado y la reduce en el navegador antes de subirla (máximo 2 MB). La imagen la ven su dueño, los usuarios activos de su misma academia y el Rector; la del Rector, todos los usuarios activos. Fuera de la academia y sin sesión, nadie.
- R4: el Dean o el Rector (según RN8) pueden desactivar y reactivar una cuenta. Una cuenta desactivada no puede iniciar sesión, pero su historial se conserva (RN14).

## Fuera de alcance

Inicio de sesión con redes sociales o SSO, autenticación en dos pasos, cuentas para tutores, gestión de dispositivos y notificaciones por correo de aprobación (salvo los correos de recuperación de contraseña y de invitación por carga CSV, spec 002).

## Preguntas abiertas

Ninguna. Queda por definir en `plan.md` cómo se hace cumplir (no en esta spec).

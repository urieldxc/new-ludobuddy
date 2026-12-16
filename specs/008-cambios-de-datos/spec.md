# Spec 008: Cambios de datos personales con aprobación

Estado: aprobada (2026-12-16). Amplía `specs/001-autenticacion-roles` (aprobación jerárquica, ámbito por academia y privacidad). Sin tecnología.

## Objetivo

Que cada persona pueda corregir sus datos desde su perfil, sin que el cambio se aplique hasta que lo apruebe quien corresponde.

## Historias de usuario

- HU1: como usuario, quiero pedir desde mi perfil un cambio de mis datos y ver en qué estado está.
- HU2: como Dean, quiero aprobar o rechazar los cambios que piden los alumnos y profesores de mi academia.
- HU3: como Rector, quiero aprobar o rechazar los cambios de cualquier persona, incluidos los Deans.

## Quién aprueba a quién

| Pide el cambio     | Lo aprueba                           |
| ------------------ | ------------------------------------ |
| Alumno o profesor  | el Dean de su academia o el Rector   |
| Dean               | el Rector                            |
| Rector             | nadie: se aplica al guardar          |

## Reglas

- R1: se pueden pedir cambios de nombre, teléfono y fecha de nacimiento. El correo, el rol, la academia y el estado de la cuenta no.
- R2: hasta que se aprueba, todos siguen viendo los datos anteriores.
- R3: cada persona tiene como máximo una solicitud pendiente. Mientras lo esté, puede cancelarla; para pedir otra cosa, la cancela y pide de nuevo.
- R4: quien aprueba ve el valor actual y el propuesto de cada dato. La solicitud se aprueba o se rechaza entera.
- R5: al rechazar se puede indicar un motivo, que ve quien lo pidió.
- R6: nadie aprueba su propia solicitud.
- R7: queda registrado quién pidió el cambio, quién lo resolvió, cuándo y los valores de antes y después.
- R8: la imagen de perfil no cambia: se sigue aplicando al momento (spec 001, R7).
- R9: se puede cambiar la fecha de nacimiento, pero no se aprueba si un alumno pasaría a ser menor sin tener tutor registrado.

## Criterios de aceptación

- CA1 (pedir): dado un usuario que no es Rector, cuando cambia sus datos en su perfil y los envía, entonces queda una solicitud pendiente y sus datos siguen como antes.
- CA2 (aprobar): dado un Dean con una solicitud de su academia, cuando la aprueba, entonces los datos nuevos se aplican.
- CA3 (rechazar): dada una solicitud pendiente, cuando se rechaza, entonces los datos no cambian y quien la pidió ve el rechazo y el motivo.
- CA4 (ámbito): dado un Dean, cuando intenta ver o resolver una solicitud de otra academia, o la de un Dean, entonces el sistema se lo impide.
- CA5 (sin atajos): dado un usuario que no es Rector, cuando intenta cambiar sus datos sin aprobación, entonces el sistema se lo impide.
- CA6 (una sola): dado un usuario con una solicitud pendiente, cuando intenta crear otra, entonces el sistema se lo impide.
- CA7 (privacidad): dado un profesor o un alumno, cuando usa la app, entonces no ve las solicitudes de otras personas.
- CA8 (rector): dado el Rector, cuando guarda cambios en su perfil, entonces se aplican al momento y quedan registrados.
- CA9 (menores): dado un alumno sin tutor, cuando pide una fecha de nacimiento que lo haría menor, entonces la solicitud no se puede aprobar y se explica por qué.

## Fuera de alcance

Cambiar el correo de acceso o el rol, editar los datos de otra persona, cambiar los datos del tutor y avisos por correo.

## Preguntas abiertas

Ninguna. Decidido el 2026-12-16: la fecha de nacimiento se puede cambiar (R9), el correo queda fuera y nadie edita directamente los datos de otra persona.

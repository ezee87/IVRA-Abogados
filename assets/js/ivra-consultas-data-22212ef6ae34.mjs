export const areas = {"constitucional-y-amparo": ["Constitucional y Amparo", "Actos de autoridad", "Protección de derechos", "Revisión de disposiciones generales", "Controversias administrativas", "Cumplimiento de resoluciones"], "civil-y-mercantil": ["Civil y Mercantil", "Incumplimiento de contratos", "Obligaciones de pago", "Controversias sobre bienes", "Responsabilidad civil", "Diferencias entre comerciantes"], "corporativo": ["Corporativo", "Organización societaria", "Acuerdos entre socios", "Actas y decisiones corporativas", "Contratos de operación", "Revisión documental de sociedades"], "regulatorio": ["Regulatorio", "Requisitos para una actividad", "Permisos y autorizaciones", "Requerimientos de autoridad", "Revisión de obligaciones aplicables", "Documentación de cumplimiento"], "recuperacion-de-cartera": ["Recuperación de Cartera", "Revisión de documentos de adeudo", "Identificación de obligaciones pendientes", "Comunicación de requerimientos de pago", "Propuestas de convenio", "Valoración de alternativas de cobro"], "familiar": ["Familiar", "Acuerdos de separación", "Responsabilidades de cuidado", "Convivencia familiar", "Obligaciones alimentarias", "Relaciones patrimoniales familiares"]};
export const plazos = ['Tengo una fecha próxima (menos de 7 días)', 'En las próximas semanas', 'Solo quiero orientación'];
export const preferencias = ['WhatsApp', 'Llamada telefónica', 'Correo electrónico'];
export const origenes = ['/', '/la-firma/', '/areas-de-practica/', '/contacto/', '/cursos/', '/oportunidades/', '/aviso-de-privacidad/', ...Object.keys(areas).map(s => '/areas-practica/'+s+'/')];
export function valid(data) {
 if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).length !== 5 || !['area','tipo','plazo','preferencia','origen'].every(k => Object.hasOwn(data,k) && typeof data[k] === 'string')) return false;
 const area = Object.values(areas).find(a => a[0] === data.area);
 return !!area && [...area.slice(1),'Otro asunto del área'].includes(data.tipo) && plazos.includes(data.plazo) && preferencias.includes(data.preferencia) && origenes.includes(data.origen);
}
export function mensaje(d) { return `Hola, IVRA Abogados. Quisiera orientación.
Área: ${d.area}
Tipo de asunto: ${d.tipo}
Plazo: ${d.plazo}
Prefiero contacto por: ${d.preferencia}`; }

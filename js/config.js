// ===== CONFIGURACIÓN DE BARATODOS =====
// Cambia aquí los datos del negocio. No hace falta tocar nada más.
window.TODOA20 = {
  // Supabase: copia estos dos valores desde Supabase > Project Settings > API.
  // Si se dejan vacíos, la página funciona en "modo demo" con el catálogo inicial.
  SUPABASE_URL: "https://crhsjmbeadfcltwrozgv.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_MwIc5tLQfDdtwtQeMrXhhw_hayDBx3_",

  // WhatsApp del negocio (con indicativo de Colombia 57, sin + ni espacios)
  // Activar solo cuando el proveedor Google esté configurado en Supabase
  GOOGLE_LOGIN: false,

  WHATSAPP: "573247651584",

  PRECIO_BASE: 20000,
  // Desde cuántas prendas se considera compra al por mayor
  MINIMO_MAYORISTA: 10,

  NOMBRE: "BaraTodos",
  // Línea que se muestra en esta tienda (slug de la tabla "lineas")
  LINEA: "todo-a-20",
  // Cupón que se entrega en "Recibe tu cupón" (debe existir y estar activo en Administrador > Cupones)
  CUPON_BIENVENIDA: "BARA20",
  CIUDAD: "Medellín",
  INSTAGRAM: "", // ej: "todoa20med"
};

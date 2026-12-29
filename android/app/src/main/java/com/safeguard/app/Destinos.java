package com.safeguard.app;

import java.util.Locale;

final class Destinos {

    static final String VUELTA_DEL_INGRESO = "/app/volver.html";

    private static final String[] DEL_INGRESO = {
            "supabase.co",
            "accounts.google.com",
    };

    private static final String[] DEL_PAGO = {
            "mercadopago.com",
            "mercadopago.com.ar",
    };

    private Destinos() {
    }

    static boolean esWeb(String esquema) {
        return "http".equalsIgnoreCase(esquema) || "https".equalsIgnoreCase(esquema);
    }

    static boolean esDelIngreso(String esquema, String servidor) {
        return "https".equalsIgnoreCase(esquema) && esDe(DEL_INGRESO, servidor);
    }

    static boolean esDelPago(String esquema, String servidor) {
        return "https".equalsIgnoreCase(esquema) && esDe(DEL_PAGO, servidor);
    }

    private static boolean esDe(String[] sitios, String servidor) {
        if (servidor == null) return false;
        String limpio = servidor.toLowerCase(Locale.ROOT);
        for (String sitio : sitios) {
            if (limpio.equals(sitio) || limpio.endsWith("." + sitio)) return true;
        }
        return false;
    }

    static boolean seAbreAdentro(
            String esquema, String servidor, boolean esNuestro, boolean estamosEnCasa, boolean sigueOtroPedido) {
        if (!esWeb(esquema)) return false;
        if (!estamosEnCasa || sigueOtroPedido || esNuestro) return true;
        return esDelPago(esquema, servidor);
    }
}

package com.safeguard.app;

import java.util.Locale;

final class Destinos {

    private static final String[] DE_LA_CUENTA = {
            "supabase.co",
            "accounts.google.com",
            "mercadopago.com",
            "mercadopago.com.ar",
    };

    private Destinos() {
    }

    static boolean esWeb(String esquema) {
        return "http".equalsIgnoreCase(esquema) || "https".equalsIgnoreCase(esquema);
    }

    static boolean esDeLaCuenta(String servidor) {
        if (servidor == null) return false;
        String limpio = servidor.toLowerCase(Locale.ROOT);
        for (String propio : DE_LA_CUENTA) {
            if (limpio.equals(propio) || limpio.endsWith("." + propio)) return true;
        }
        return false;
    }

    static boolean seAbreAdentro(
            String esquema, String servidor, boolean esNuestro, boolean estamosEnCasa, boolean sigueOtroPedido) {
        if (!esWeb(esquema)) return false;
        if (!estamosEnCasa || sigueOtroPedido || esNuestro) return true;
        return "https".equalsIgnoreCase(esquema) && esDeLaCuenta(servidor);
    }
}

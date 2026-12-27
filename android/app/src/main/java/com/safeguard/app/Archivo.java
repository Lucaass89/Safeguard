package com.safeguard.app;

import java.util.regex.Pattern;

final class Archivo {

    private static final int LARGO_DEL_NOMBRE = 80;
    private static final String POR_DEFECTO = "safeguard.txt";
    private static final Pattern NO_VA_EN_UN_NOMBRE = Pattern.compile("[\\\\/:*?\"<>|\\p{Cntrl}]+");
    private static final Pattern TIPO = Pattern.compile("[a-z0-9.+-]+/[a-z0-9.+-]+");

    private Archivo() {
    }

    static String nombreSeguro(String pedido) {
        if (pedido == null) return POR_DEFECTO;
        String limpio = NO_VA_EN_UN_NOMBRE.matcher(pedido).replaceAll("-").trim();
        while (limpio.startsWith(".")) limpio = limpio.substring(1);
        if (limpio.isEmpty()) return POR_DEFECTO;
        if (limpio.length() <= LARGO_DEL_NOMBRE) return limpio;
        int punto = limpio.lastIndexOf('.');
        String extension = punto > 0 && limpio.length() - punto <= 6 ? limpio.substring(punto) : "";
        return limpio.substring(0, LARGO_DEL_NOMBRE - extension.length()) + extension;
    }

    static String tipoSeguro(String pedido) {
        return pedido != null && TIPO.matcher(pedido).matches() ? pedido : "text/plain";
    }

    static String tipoParaElegir(String[] pedidos) {
        if (pedidos == null || pedidos.length != 1 || pedidos[0] == null) return "*/*";
        String unico = pedidos[0].trim();
        return unico.endsWith("/*") || TIPO.matcher(unico).matches() ? unico : "*/*";
    }
}

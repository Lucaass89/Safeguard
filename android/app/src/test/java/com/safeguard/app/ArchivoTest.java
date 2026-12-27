package com.safeguard.app;

import org.junit.Test;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

public class ArchivoTest {

    @Test
    public void elNombreNoPuedeSalirDeLaCarpeta() {
        assertEquals("personas-con-error.csv", Archivo.nombreSeguro("personas-con-error.csv"));
        assertEquals("-datos.json", Archivo.nombreSeguro("../datos.json"));
        assertEquals("a-b-c.csv", Archivo.nombreSeguro("a/b\\c.csv"));
        assertEquals("safeguard.txt", Archivo.nombreSeguro("  ... "));
        assertEquals("safeguard.txt", Archivo.nombreSeguro(null));
    }

    @Test
    public void unNombreLargoConservaLaExtension() {
        String nombre = Archivo.nombreSeguro("a".repeat(200) + ".json");
        assertEquals(80, nombre.length());
        assertTrue(nombre.endsWith(".json"));
    }

    @Test
    public void elTipoRaroSeGuardaComoTexto() {
        assertEquals("application/json", Archivo.tipoSeguro("application/json"));
        assertEquals("text/plain", Archivo.tipoSeguro("cualquier cosa"));
        assertEquals("text/plain", Archivo.tipoSeguro(null));
    }

    @Test
    public void conVariosTiposOExtensionesSePuedeElegirCualquierArchivo() {
        assertEquals("image/*", Archivo.tipoParaElegir(new String[]{"image/*"}));
        assertEquals("application/pdf", Archivo.tipoParaElegir(new String[]{"application/pdf"}));
        assertEquals("*/*", Archivo.tipoParaElegir(new String[]{".csv", ".xlsx", "text/csv"}));
        assertEquals("*/*", Archivo.tipoParaElegir(new String[]{".csv"}));
        assertEquals("*/*", Archivo.tipoParaElegir(new String[]{""}));
        assertEquals("*/*", Archivo.tipoParaElegir(null));
    }
}

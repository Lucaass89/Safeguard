package com.safeguard.app;

import org.junit.Test;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

public class DestinosTest {

    @Test
    public void unEnlaceDeAfueraSaleDeLaApp() {
        assertFalse(Destinos.seAbreAdentro("https", "www.virustotal.com", false, true, false));
        assertFalse(Destinos.seAbreAdentro("https", "wa.me", false, true, false));
        assertFalse(Destinos.seAbreAdentro("http", "www.mercadopago.com.ar", false, true, false));
    }

    @Test
    public void nuestroSitioLaCuentaYElPagoQuedanAdentro() {
        assertTrue(Destinos.seAbreAdentro("https", "safeguard-ar.vercel.app", true, true, false));
        assertTrue(Destinos.seAbreAdentro("https", "axbwxsghgxcqhjxckqcp.supabase.co", false, true, false));
        assertTrue(Destinos.seAbreAdentro("https", "www.mercadopago.com.ar", false, true, false));
    }

    @Test
    public void unaVezAfueraSeSigueAdentroHastaVolver() {
        assertTrue(Destinos.seAbreAdentro("https", "myaccount.google.com", false, false, false));
        assertTrue(Destinos.seAbreAdentro("https", "accounts.google.com.ar", false, true, true));
    }

    @Test
    public void unServidorParecidoNoPasaPorPropio() {
        assertFalse(Destinos.esDeLaCuenta("mercadopago.com.ar.ejemplo.net"));
        assertFalse(Destinos.esDeLaCuenta("mimercadopago.com.ar"));
        assertFalse(Destinos.esDeLaCuenta("accounts-google.com"));
        assertFalse(Destinos.esDeLaCuenta(null));
        assertTrue(Destinos.esDeLaCuenta("WWW.MercadoPago.com.ar"));
    }

    @Test
    public void loQueNoEsWebNoSeAbreAdentro() {
        assertFalse(Destinos.seAbreAdentro("mailto", null, false, true, false));
        assertFalse(Destinos.seAbreAdentro("intent", "algo", false, false, true));
        assertFalse(Destinos.seAbreAdentro(null, null, false, true, false));
    }
}

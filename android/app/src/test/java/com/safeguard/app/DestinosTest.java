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
    public void nuestroSitioYElPagoQuedanAdentro() {
        assertTrue(Destinos.seAbreAdentro("https", "safeguard-ar.vercel.app", true, true, false));
        assertTrue(Destinos.seAbreAdentro("https", "www.mercadopago.com.ar", false, true, false));
    }

    @Test
    public void elIngresoConGoogleNoSeAbreAdentro() {
        for (String servidor : new String[]{"axbwxsghgxcqhjxckqcp.supabase.co", "accounts.google.com", "ACCOUNTS.Google.com"}) {
            assertTrue(Destinos.esDelIngreso("https", servidor));
            assertFalse(Destinos.seAbreAdentro("https", servidor, false, true, false));
        }
    }

    @Test
    public void loDemasNoPasaPorElIngreso() {
        assertFalse(Destinos.esDelIngreso("https", "safeguard-ar.vercel.app"));
        assertFalse(Destinos.esDelIngreso("https", "www.mercadopago.com.ar"));
        assertFalse(Destinos.esDelIngreso("https", "accounts.google.com.ejemplo.net"));
        assertFalse(Destinos.esDelIngreso("https", "misupabase.co"));
        assertFalse(Destinos.esDelIngreso("http", "accounts.google.com"));
        assertFalse(Destinos.esDelIngreso("safeguard", "tema"));
        assertFalse(Destinos.esDelIngreso(null, null));
    }

    @Test
    public void unaVezAfueraSeSigueAdentroHastaVolver() {
        assertTrue(Destinos.seAbreAdentro("https", "www.mercadolibre.com.ar", false, false, false));
        assertTrue(Destinos.seAbreAdentro("https", "www.mercadolibre.com.ar", false, true, true));
    }

    @Test
    public void unServidorParecidoNoPasaPorPropio() {
        assertFalse(Destinos.esDelPago("https", "mercadopago.com.ar.ejemplo.net"));
        assertFalse(Destinos.esDelPago("https", "mimercadopago.com.ar"));
        assertFalse(Destinos.esDelPago("http", "www.mercadopago.com.ar"));
        assertFalse(Destinos.esDelPago("https", null));
        assertTrue(Destinos.esDelPago("https", "WWW.MercadoPago.com.ar"));
    }

    @Test
    public void loQueNoEsWebNoSeAbreAdentro() {
        assertFalse(Destinos.seAbreAdentro("mailto", null, false, true, false));
        assertFalse(Destinos.seAbreAdentro("intent", "algo", false, false, true));
        assertFalse(Destinos.seAbreAdentro(null, null, false, true, false));
    }
}

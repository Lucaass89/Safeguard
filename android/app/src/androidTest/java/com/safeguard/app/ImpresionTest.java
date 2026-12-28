package com.safeguard.app;

import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.RespuestaDeEscritura;
import android.system.ErrnoException;
import android.system.Os;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Random;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

@RunWith(AndroidJUnit4.class)
public class ImpresionTest {

    private static final int PLAZO_S = 20;

    private final Pagina pagina = new Pagina();
    private File carpeta;
    private Impresion impresion;

    @Before
    public void preparar() {
        carpeta = new File(InstrumentationRegistry.getInstrumentation().getTargetContext().getCacheDir(), "impresiones");
        assertTrue(carpeta.isDirectory() || carpeta.mkdirs());
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> impresion = new Impresion(pagina, carpeta));
    }

    @After
    public void noQuedaNadaGuardado() {
        assertTrue(carpeta.delete());
    }

    @Test
    public void elDocumentoLlegaEntero() throws Exception {
        byte[] documento = documento(1);
        Pedido pedido = new Pedido();
        pagina.escribe(documento);
        assertArrayEquals(documento, pedido.leerTodo());
        assertEquals("terminó", pedido.contestaron());
    }

    @Test
    public void laPaginaQuedaLibreAunqueNadieLeaElDocumento() throws Exception {
        Pedido pedido = new Pedido();
        pagina.escribe(documento(2));
        assertTrue(pagina.libre.tryAcquire(PLAZO_S, TimeUnit.SECONDS));
        pedido.cancelar.cancel();
        assertEquals("canceló", pedido.contestaron());
    }

    @Test
    public void cancelarSeContestaAunqueLaPaginaSigaArmandolo() throws Exception {
        Pedido pedido = new Pedido();
        pedido.cancelar.cancel();
        assertEquals("canceló", pedido.contestaron());
        assertEquals(0, pedido.leerTodo().length);
        pagina.escribe(documento(3));
        assertTrue(pagina.libre.tryAcquire(PLAZO_S, TimeUnit.SECONDS));
    }

    @Test
    public void elSegundoPedidoEsperaAQueLaPaginaTermineElPrimero() throws Exception {
        Pedido primero = new Pedido();
        primero.cancelar.cancel();
        Pedido segundo = new Pedido();
        pagina.escribe(documento(4));
        byte[] documento = documento(5);
        pagina.escribe(documento);
        assertArrayEquals(documento, segundo.leerTodo());
        assertEquals("terminó", segundo.contestaron());
        assertEquals("canceló", primero.contestaron());
    }

    @Test
    public void siElServicioSeCierraSeAvisaQueFallo() throws Exception {
        Pedido pedido = new Pedido();
        pedido.lectura.close();
        pagina.escribe(documento(6));
        assertEquals("falló", pedido.contestaron());
    }

    @Test
    public void siLaPaginaNoPudoArmarloSeAvisaQueFallo() throws Exception {
        Pedido pedido = new Pedido();
        pagina.escribe(new byte[0]);
        assertEquals("falló", pedido.contestaron());
    }

    @Test
    public void siLaPaginaNoPuedeEmpezarSeAvisaQueFallo() throws Exception {
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> pagina.ocupada = true);
        assertEquals("falló", new Pedido().contestaron());
    }

    private static byte[] documento(int semilla) {
        byte[] datos = new byte[400_000];
        new Random(semilla).nextBytes(datos);
        return datos;
    }

    private final class Pedido {

        final CancellationSignal cancelar = new CancellationSignal();
        final ParcelFileDescriptor lectura;
        private final Respuesta respuesta;

        Pedido() throws IOException {
            ParcelFileDescriptor[] tubo = ParcelFileDescriptor.createPipe();
            lectura = tubo[0];
            respuesta = new Respuesta(tubo[1]);
            PageRange[] hojas = {PageRange.ALL_PAGES};
            InstrumentationRegistry.getInstrumentation().runOnMainSync(
                    () -> impresion.onWrite(hojas, tubo[1], cancelar, respuesta));
        }

        String contestaron() throws InterruptedException {
            return respuesta.llegaron.poll(PLAZO_S, TimeUnit.SECONDS);
        }

        byte[] leerTodo() throws IOException {
            ByteArrayOutputStream todo = new ByteArrayOutputStream();
            try (InputStream entrada = new ParcelFileDescriptor.AutoCloseInputStream(lectura)) {
                byte[] tanda = new byte[8192];
                int leidos;
                while ((leidos = entrada.read(tanda)) != -1) todo.write(tanda, 0, leidos);
            }
            return todo.toByteArray();
        }
    }

    private static final class Pagina extends PrintDocumentAdapter {

        final Semaphore libre = new Semaphore(0);
        boolean ocupada;
        private final Handler principal = new Handler(Looper.getMainLooper());
        private final BlockingQueue<byte[]> documentos = new LinkedBlockingQueue<>();

        void escribe(byte[] documento) {
            documentos.add(documento);
        }

        @Override
        public void onLayout(PrintAttributes antes, PrintAttributes ahora, CancellationSignal cancelar,
                             LayoutResultCallback respuesta, Bundle extras) {
        }

        @Override
        public void onWrite(PageRange[] hojas, ParcelFileDescriptor destino, CancellationSignal cancelar,
                            WriteResultCallback respuesta) {
            if (ocupada) throw new IllegalStateException("printing is already pending");
            ocupada = true;
            new Thread(() -> {
                boolean pudo = armar(destino);
                principal.post(() -> {
                    if (pudo) respuesta.onWriteFinished(hojas);
                    else respuesta.onWriteFailed(null);
                    ocupada = false;
                    libre.release();
                });
            }).start();
        }

        private boolean armar(ParcelFileDescriptor destino) {
            try {
                byte[] documento = documentos.take();
                int puestos = 0;
                while (puestos < documento.length) {
                    puestos += Os.write(destino.getFileDescriptor(), documento, puestos, documento.length - puestos);
                }
                return documento.length > 0;
            } catch (ErrnoException | IOException | InterruptedException e) {
                return false;
            }
        }
    }

    private static final class Respuesta extends RespuestaDeEscritura {

        final BlockingQueue<String> llegaron = new LinkedBlockingQueue<>();
        private final ParcelFileDescriptor destino;

        Respuesta(ParcelFileDescriptor destino) {
            this.destino = destino;
        }

        private void anotar(String que) {
            try {
                destino.close();
                llegaron.add(que);
            } catch (IOException e) {
                llegaron.add(String.valueOf(e.getMessage()));
            }
        }

        @Override
        public void onWriteFinished(PageRange[] escritas) {
            anotar("terminó");
        }

        @Override
        public void onWriteFailed(CharSequence error) {
            anotar("falló");
        }

        @Override
        public void onWriteCancelled() {
            anotar("canceló");
        }
    }
}

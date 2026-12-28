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
import android.system.OsConstants;
import android.system.StructPollfd;

import java.io.File;
import java.io.FileDescriptor;
import java.io.IOException;
import java.util.concurrent.atomic.AtomicBoolean;

final class Impresion extends PrintDocumentAdapter {

    private static final int TANDA = 4096;
    private static final int ESPERA_MS = 500;

    private final PrintDocumentAdapter pagina;
    private final File carpeta;
    private final Handler principal = new Handler(Looper.getMainLooper());
    private boolean ocupada;
    private Runnable enEspera;

    Impresion(PrintDocumentAdapter pagina, File carpeta) {
        this.pagina = pagina;
        this.carpeta = carpeta;
    }

    @Override
    public void onStart() {
        pagina.onStart();
    }

    @Override
    public void onLayout(PrintAttributes antes, PrintAttributes ahora, CancellationSignal cancelar,
                         LayoutResultCallback respuesta, Bundle extras) {
        pagina.onLayout(antes, ahora, cancelar, respuesta, extras);
    }

    @Override
    public void onWrite(PageRange[] hojas, ParcelFileDescriptor destino, CancellationSignal cancelar,
                        WriteResultCallback respuesta) {
        Entrega entrega;
        try {
            entrega = new Entrega(destino, cancelar, respuesta);
        } catch (LinkageError e) {
            pagina.onWrite(hojas, destino, cancelar, respuesta);
            return;
        }
        cancelar.setOnCancelListener(entrega::avisarQueSeCancelo);
        if (ocupada) {
            enEspera = () -> escribir(hojas, entrega);
        } else {
            escribir(hojas, entrega);
        }
    }

    @Override
    public void onFinish() {
        pagina.onFinish();
    }

    private void escribir(PageRange[] hojas, Entrega entrega) {
        if (entrega.cancelar.isCanceled()) return;
        ocupada = true;
        try {
            entrega.borrador = abrirBorrador();
            pagina.onWrite(hojas, entrega.borrador, entrega.cancelar, entrega);
        } catch (IOException | RuntimeException e) {
            entrega.onWriteFailed(null);
        }
    }

    private void seDesocupo() {
        principal.post(() -> {
            ocupada = false;
            Runnable sigue = enEspera;
            enEspera = null;
            if (sigue != null) sigue.run();
        });
    }

    @SuppressWarnings("ResultOfMethodCallIgnored")
    private ParcelFileDescriptor abrirBorrador() throws IOException {
        File archivo = File.createTempFile("impresion", null, carpeta);
        try {
            return ParcelFileDescriptor.open(archivo, ParcelFileDescriptor.MODE_READ_WRITE);
        } finally {
            archivo.delete();
        }
    }

    private static boolean pasar(FileDescriptor borrador, FileDescriptor destino, CancellationSignal cancelar)
            throws ErrnoException, IOException {
        StructPollfd lugar = new StructPollfd();
        lugar.fd = destino;
        lugar.events = (short) OsConstants.POLLOUT;
        StructPollfd[] espera = {lugar};
        byte[] tanda = new byte[TANDA];
        Os.lseek(borrador, 0, OsConstants.SEEK_SET);
        int leidos;
        while ((leidos = Os.read(borrador, tanda, 0, tanda.length)) > 0) {
            int pasados = 0;
            while (pasados < leidos) {
                if (cancelar.isCanceled()) return false;
                if (Os.poll(espera, ESPERA_MS) == 0) continue;
                pasados += Os.write(destino, tanda, pasados, leidos - pasados);
            }
        }
        return true;
    }

    private final class Entrega extends RespuestaDeEscritura {

        final CancellationSignal cancelar;
        ParcelFileDescriptor borrador;
        private final ParcelFileDescriptor destino;
        private final WriteResultCallback respuesta;
        private final AtomicBoolean contestada = new AtomicBoolean();

        Entrega(ParcelFileDescriptor destino, CancellationSignal cancelar, WriteResultCallback respuesta) {
            this.destino = destino;
            this.cancelar = cancelar;
            this.respuesta = respuesta;
        }

        @Override
        public void onWriteFinished(PageRange[] escritas) {
            seDesocupo();
            new Thread(() -> entregar(escritas), "impresion").start();
        }

        @Override
        public void onWriteFailed(CharSequence error) {
            seDesocupo();
            soltarBorrador();
            if (contestada.compareAndSet(false, true)) respuesta.onWriteFailed(error);
        }

        @Override
        public void onWriteCancelled() {
            seDesocupo();
            soltarBorrador();
            avisarQueSeCancelo();
        }

        void avisarQueSeCancelo() {
            if (contestada.compareAndSet(false, true)) respuesta.onWriteCancelled();
        }

        private void entregar(PageRange[] escritas) {
            boolean entero;
            try (ParcelFileDescriptor salida = destino.dup()) {
                entero = pasar(borrador.getFileDescriptor(), salida.getFileDescriptor(), cancelar);
            } catch (ErrnoException | IOException e) {
                entero = false;
            }
            soltarBorrador();
            if (cancelar.isCanceled()) {
                avisarQueSeCancelo();
            } else if (contestada.compareAndSet(false, true)) {
                if (entero) respuesta.onWriteFinished(escritas);
                else respuesta.onWriteFailed(null);
            }
        }

        private void soltarBorrador() {
            try {
                if (borrador != null) borrador.close();
            } catch (IOException ignorado) {
                return;
            }
        }
    }
}

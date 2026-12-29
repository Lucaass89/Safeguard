package com.safeguard.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.LayerDrawable;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Parcel;
import android.os.SystemClock;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.textclassifier.TextClassifier;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.SslErrorHandler;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.RequiresApi;
import androidx.appcompat.app.AppCompatActivity;
import androidx.browser.customtabs.CustomTabColorSchemeParams;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.lifecycle.Lifecycle;

import com.google.firebase.messaging.FirebaseMessaging;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URISyntaxException;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

public class MainActivity extends AppCompatActivity {

    private static final String SITIO = "https://safeguard-ar.vercel.app";
    private static final String SITIO_ANTERIOR = "safeguardd.vercel.app";
    private static final String AGENTE = " SafeGuardApp/11";
    static final String PREFERENCIAS = "avisos";
    private static final String TEMA = "tema";
    private static final String CLARO = "claro";
    private static final String[] TEMAS = {"anuncios", "estafas"};
    private static final int MAXIMO_COMPARTIDO = 20000;
    private static final int MAXIMO_COPIADO = 2000;
    private static final int MAXIMO_PEGADO = 200000;
    private static final int MAXIMO_ESTADO = 200000;
    private static final long ANDUVO_BIEN_MS = 30000;
    private static final String ESTADO_SITIO = "sitio";
    private static final String ESTADO_DIRECCION = "direccion";
    private static final String POR_GUARDAR = "por-guardar";
    private static final String PAGINA_DE_ERROR = "\"chrome-error:\"";
    private static final Pattern PARECE_ENLACE = Pattern.compile(
            "https?://|www\\.|[a-z0-9-]+\\.[a-z]{2,}", Pattern.CASE_INSENSITIVE);

    private WebView sitio;
    private View aviso;
    private View arranque;
    private ProgressBar carga;
    private LayerDrawable bordes;
    private String ultimaDireccion = SITIO;
    private String visitaAfuera;
    private long ultimaCarga = -1;
    private boolean yaSeCayo;
    private boolean imprimiendo;
    private long ultimoCopiado = -1;
    private ValueCallback<Uri[]> archivoPendiente;
    private PermissionRequest permisoCamaraPendiente;

    private final ActivityResultLauncher<Intent> elegirArchivo = registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(),
            resultado -> {
                ValueCallback<Uri[]> callback = archivoPendiente;
                archivoPendiente = null;
                if (callback != null) {
                    callback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(
                            resultado.getResultCode(), resultado.getData()));
                }
            });

    private final ActivityResultLauncher<String> pedirPermisoCamara = registerForActivityResult(
            new ActivityResultContracts.RequestPermission(),
            concedido -> {
                PermissionRequest pedido = permisoCamaraPendiente;
                permisoCamaraPendiente = null;
                if (pedido == null) return;
                if (concedido) {
                    pedido.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                } else {
                    pedido.deny();
                }
            });

    private final ActivityResultLauncher<String> pedirPermisoAvisos = registerForActivityResult(
            new ActivityResultContracts.RequestPermission(),
            concedido -> {
                aplicarTemas();
                responderAvisos();
            });

    private final ActivityResultLauncher<Intent> elegirDondeGuardar = registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(),
            resultado -> {
                Uri destino = resultado.getData() != null ? resultado.getData().getData() : null;
                if (resultado.getResultCode() == RESULT_OK && destino != null) escribirEn(destino);
                descartarPorGuardar();
            });

    @Override
    protected void onCreate(Bundle guardado) {
        super.onCreate(guardado);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        setContentView(R.layout.activity_main);

        sitio = findViewById(R.id.sitio);
        aviso = findViewById(R.id.aviso);
        arranque = findViewById(R.id.arranque);
        carga = findViewById(R.id.carga);
        findViewById(R.id.reintentar).setOnClickListener(v -> reintentar());

        View raiz = findViewById(R.id.raiz);
        prepararBordes(raiz);
        ViewCompat.setOnApplyWindowInsetsListener(raiz, (vista, insets) -> {
            Insets barras = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                            | WindowInsetsCompat.Type.displayCutout()
                            | WindowInsetsCompat.Type.ime());
            vista.setPadding(barras.left, barras.top, barras.right, barras.bottom);
            bordes.setLayerHeight(1, barras.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        Avisos.crearCanal(this);
        prepararSitio();
        abrirDondeEstaba(guardado);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (sitio != null && sitio.canGoBack()) {
                    sitio.goBack();
                    return;
                }
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
                setEnabled(true);
            }
        });
    }

    private void abrirDondeEstaba(Bundle guardado) {
        ultimaDireccion = direccionInicial(guardado);
        Bundle estado = guardado != null ? guardado.getBundle(ESTADO_SITIO) : null;
        if (estado != null) sitio.getSettings().setCacheMode(WebSettings.LOAD_NO_CACHE);
        if (estado == null || sitio.restoreState(estado) == null) cargar(ultimaDireccion);
    }

    private void cargar(String direccion) {
        ultimaDireccion = direccion;
        sitio.loadUrl(direccion);
    }

    private void reemplazar(String direccion) {
        ultimaDireccion = direccion;
        sitio.evaluateJavascript("location.replace(" + JSONObject.quote(direccion) + ")", null);
    }

    private String direccionInicial(Bundle guardado) {
        if (guardado != null) return guardado.getString(ESTADO_DIRECCION, SITIO);
        Intent intento = getIntent();
        boolean yaSeUso = intento != null
                && (intento.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        String pedida = yaSeUso ? null : direccionPedida(intento);
        return pedida != null ? pedida : SITIO;
    }

    private String direccionPedida(Intent intento) {
        String compartido = direccionCompartida(intento);
        if (compartido != null) return compartido;
        String vuelta = direccionDeVuelta(intento);
        return vuelta != null ? vuelta : direccionDeAviso(intento);
    }

    @Override
    protected void onSaveInstanceState(Bundle salida) {
        super.onSaveInstanceState(salida);
        salida.putString(ESTADO_DIRECCION, ultimaDireccion);
        if (sitio == null) return;
        Bundle estado = new Bundle();
        if (sitio.saveState(estado) != null && cuantoOcupa(estado) <= MAXIMO_ESTADO) {
            salida.putBundle(ESTADO_SITIO, estado);
        }
    }

    private int cuantoOcupa(Bundle estado) {
        Parcel paquete = Parcel.obtain();
        try {
            estado.writeToParcel(paquete, 0);
            return paquete.dataSize();
        } finally {
            paquete.recycle();
        }
    }

    private void prepararBordes(View raiz) {
        bordes = new LayerDrawable(new Drawable[]{new ColorDrawable(), new ColorDrawable()});
        bordes.setLayerGravity(1, Gravity.BOTTOM);
        bordes.setLayerHeight(1, 0);
        raiz.setBackground(bordes);
        pintarBordes(R.color.arranque_arriba, R.color.arranque_abajo, true, false);
    }

    @SuppressWarnings("deprecation")
    private void pintarBordes(int arriba, int abajo, boolean oscurosArriba, boolean oscurosAbajo) {
        boolean seVenLosDeAbajo = !oscurosAbajo || Build.VERSION.SDK_INT >= Build.VERSION_CODES.O;
        int colorArriba = ContextCompat.getColor(this, arriba);
        int colorAbajo = ContextCompat.getColor(this, seVenLosDeAbajo ? abajo : R.color.barra_oscura);
        ((ColorDrawable) bordes.getDrawable(0)).setColor(colorArriba);
        ((ColorDrawable) bordes.getDrawable(1)).setColor(colorAbajo);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            getWindow().setStatusBarColor(colorArriba);
            getWindow().setNavigationBarColor(colorAbajo);
        }
        WindowInsetsControllerCompat barras = WindowCompat.getInsetsController(
                getWindow(), getWindow().getDecorView());
        barras.setAppearanceLightStatusBars(oscurosArriba);
        barras.setAppearanceLightNavigationBars(oscurosAbajo);
    }

    private void pintarSegunTema(boolean claro) {
        int fondo = claro ? R.color.fondo_claro : R.color.fondo_oscuro;
        int letra = claro ? R.color.fondo_oscuro : R.color.fondo_claro;
        pintarBordes(fondo, claro ? R.color.barra_clara : R.color.barra_oscura, claro, claro);
        aviso.setBackgroundColor(ContextCompat.getColor(this, fondo));
        ((TextView) findViewById(R.id.aviso_texto)).setTextColor(ContextCompat.getColor(this, letra));
        if (sitio != null) sitio.setBackgroundColor(ContextCompat.getColor(this, fondo));
    }

    private void leerTema() {
        if (!estaEnNuestroSitio()) return;
        sitio.evaluateJavascript("document.documentElement.dataset.tema", valor -> {
            if (valor == null || "null".equals(valor) || arranque.getVisibility() != View.GONE) return;
            String tema = valor.replace("\"", "");
            preferencias().edit().putString(TEMA, tema).apply();
            pintarSegunTema(CLARO.equals(tema));
        });
    }

    private void mostrarArranque() {
        aviso.setVisibility(View.GONE);
        arranque.setVisibility(View.VISIBLE);
        pintarBordes(R.color.arranque_arriba, R.color.arranque_abajo, true, false);
    }

    private void terminarArranque() {
        if (arranque.getVisibility() == View.GONE) return;
        arranque.setVisibility(View.GONE);
        pintarSegunTema(CLARO.equals(preferencias().getString(TEMA, null)));
    }

    private void mostrarAviso(int texto) {
        terminarArranque();
        ((TextView) findViewById(R.id.aviso_texto)).setText(texto);
        aviso.setVisibility(View.VISIBLE);
    }

    private void avisarSiNoAbrio(WebView vista) {
        vista.evaluateJavascript("location.protocol", valor -> {
            if (PAGINA_DE_ERROR.equals(valor) && aviso.getVisibility() != View.VISIBLE) {
                mostrarAviso(R.string.sin_conexion);
            }
        });
    }

    private void reintentar() {
        if (sitio == null) {
            reabrir(ultimaDireccion);
        } else if (sitio.getUrl() == null) {
            cargar(ultimaDireccion);
        } else {
            sitio.reload();
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void prepararSitio() {
        WebSettings ajustes = sitio.getSettings();
        ajustes.setJavaScriptEnabled(true);
        ajustes.setDomStorageEnabled(true);
        ajustes.setUseWideViewPort(true);
        ajustes.setLoadWithOverviewMode(true);
        ajustes.setAllowFileAccess(false);
        ajustes.setAllowContentAccess(true);
        ajustes.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        String agente = ajustes.getUserAgentString();
        if (agente != null) {
            agente = agente.replace("; wv", "");
            if (!agente.contains("SafeGuardApp")) agente = agente + AGENTE;
            ajustes.setUserAgentString(agente);
        }

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(sitio, true);

        sitio.setWebViewClient(new ClienteDelSitio());
        sitio.setWebChromeClient(new VentanaDelSitio());
        sitio.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) ->
                guardarDescarga(url, userAgent, contentDisposition, mimeType));
    }

    private final class ClienteDelSitio extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri destino = request.getUrl();
            if (destino == null || destino.getScheme() == null) return true;
            if ("about".equalsIgnoreCase(destino.getScheme())) return false;
            boolean pideOtraApp = !Destinos.esWeb(destino.getScheme());
            if (pideOtraApp && !request.isForMainFrame() && !request.hasGesture()) return true;
            if ("safeguard".equalsIgnoreCase(destino.getScheme())) {
                if (request.isForMainFrame() && estaEnNuestroSitio()) atender(destino);
                return true;
            }
            if (request.isForMainFrame() && estaEnNuestroSitio()
                    && Destinos.esDelIngreso(destino.getScheme(), destino.getHost())) {
                abrirIngreso(destino);
                return true;
            }
            boolean adentro = Destinos.seAbreAdentro(
                    destino.getScheme(),
                    destino.getHost(),
                    esNuestroSitio(destino),
                    estaEnNuestroSitio(),
                    request.isRedirect() || !request.isForMainFrame());
            if (!adentro && abrirAfuera(destino)) return true;
            if (request.isForMainFrame()) visitaAfuera = esNuestroSitio(destino) ? null : destino.toString();
            return false;
        }

        @Override
        public void onPageStarted(WebView view, String url, Bitmap favicon) {
            view.getSettings().setCacheMode(WebSettings.LOAD_DEFAULT);
            aviso.setVisibility(View.GONE);
        }

        @Override
        public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
            if (url != null && esNuestroSitio(Uri.parse(url))) ultimaDireccion = url;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            ultimaCarga = SystemClock.elapsedRealtime();
            terminarArranque();
            leerTema();
            if (hasWindowFocus()) revisarPortapapeles();
            if (preferencias().getBoolean("decidido", false)) responderAvisos();
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) mostrarAviso(R.string.sin_conexion);
        }

        @Override
        public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
            handler.cancel();
            String direccion = error.getUrl();
            if (direccion.equals(visitaAfuera) || esNuestroSitio(Uri.parse(direccion))) {
                mostrarAviso(R.string.conexion_insegura);
            }
        }

        @Override
        @RequiresApi(Build.VERSION_CODES.O)
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (view == sitio) seCayoElSitio();
            return true;
        }
    }

    private final class VentanaDelSitio extends WebChromeClient {
        @Override
        public void onProgressChanged(WebView view, int nuevo) {
            carga.setVisibility(nuevo >= 100 ? View.GONE : View.VISIBLE);
            carga.setProgress(nuevo);
            if (nuevo >= 100) avisarSiNoAbrio(view);
        }

        @Override
        public boolean onShowFileChooser(
                WebView view, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
            if (archivoPendiente != null) archivoPendiente.onReceiveValue(null);
            archivoPendiente = filePathCallback;
            Intent elegir = new Intent(Intent.ACTION_GET_CONTENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(Archivo.tipoParaElegir(fileChooserParams.getAcceptTypes()));
            try {
                elegirArchivo.launch(elegir);
                return true;
            } catch (ActivityNotFoundException e) {
                archivoPendiente = null;
                avisar(R.string.sin_app_de_archivos);
                return false;
            }
        }

        @Override
        public void onPermissionRequest(PermissionRequest request) {
            if (!esNuestroSitio(request.getOrigin()) || !pideCamara(request)) {
                request.deny();
                return;
            }
            if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA)
                    == PackageManager.PERMISSION_GRANTED) {
                request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            } else {
                if (permisoCamaraPendiente != null) permisoCamaraPendiente.deny();
                permisoCamaraPendiente = request;
                pedirPermisoCamara.launch(Manifest.permission.CAMERA);
            }
        }

        @Override
        public void onPermissionRequestCanceled(PermissionRequest request) {
            if (request.equals(permisoCamaraPendiente)) permisoCamaraPendiente = null;
        }
    }

    private void seCayoElSitio() {
        boolean anduvoBien = ultimaCarga >= 0
                && SystemClock.elapsedRealtime() - ultimaCarga >= ANDUVO_BIEN_MS;
        boolean otraVez = yaSeCayo && !anduvoBien;
        yaSeCayo = true;
        ultimaCarga = -1;
        archivoPendiente = null;
        permisoCamaraPendiente = null;
        carga.setVisibility(View.GONE);
        soltarSitio();
        if (otraVez) {
            ultimaDireccion = SITIO;
            mostrarAviso(R.string.se_cerro);
        } else if (getLifecycle().getCurrentState().isAtLeast(Lifecycle.State.STARTED)) {
            reabrir(ultimaDireccion);
        }
    }

    private void soltarSitio() {
        if (sitio == null) return;
        ViewGroup raiz = findViewById(R.id.raiz);
        raiz.removeView(sitio);
        sitio.destroy();
        sitio = null;
    }

    private void reabrir(String direccion) {
        mostrarArranque();
        ViewGroup raiz = findViewById(R.id.raiz);
        sitio = new WebView(this);
        sitio.setId(R.id.sitio);
        raiz.addView(sitio, 0, new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        prepararSitio();
        cargar(direccion);
    }

    private void atender(Uri pedido) {
        String servidor = pedido.getHost();
        if (servidor == null) return;
        switch (servidor) {
            case "portapapeles":
                revisarPortapapeles();
                break;
            case "notificaciones":
                configurarAvisos(pedido);
                break;
            case "pegar":
                pegarLoCopiado();
                break;
            case "guardar":
                guardar(pedido);
                break;
            case "imprimir":
                imprimir();
                break;
            case "tema":
                leerTema();
                break;
            default:
                break;
        }
    }

    private void avisar(int texto) {
        Toast.makeText(this, texto, Toast.LENGTH_LONG).show();
    }

    private void contarAlSitio(String evento, String detalle) {
        if (sitio == null) return;
        sitio.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('" + evento + "',{detail:" + detalle + "}))", null);
    }

    private boolean esNuestroSitio(Uri origen) {
        if (origen == null) return false;
        Uri sitioUri = Uri.parse(SITIO);
        return "https".equalsIgnoreCase(origen.getScheme())
                && origen.getHost() != null
                && (origen.getHost().equalsIgnoreCase(sitioUri.getHost())
                        || origen.getHost().equalsIgnoreCase(SITIO_ANTERIOR));
    }

    private boolean estaEnNuestroSitio() {
        String actual = sitio != null ? sitio.getUrl() : null;
        return actual != null && esNuestroSitio(Uri.parse(actual));
    }

    private boolean seVeNuestroSitio() {
        return ultimaCarga >= 0 && aviso.getVisibility() != View.VISIBLE && estaEnNuestroSitio();
    }

    private String direccionCompartida(Intent intento) {
        if (intento == null || !Intent.ACTION_SEND.equals(intento.getAction())) return null;
        String tipo = intento.getType();
        if (tipo == null || !tipo.startsWith("text/")) return null;
        CharSequence texto = intento.getCharSequenceExtra(Intent.EXTRA_TEXT);
        if (texto == null) return null;
        String limpio = texto.toString().trim();
        if (limpio.isEmpty()) return null;
        if (limpio.length() > MAXIMO_COMPARTIDO) limpio = limpio.substring(0, MAXIMO_COMPARTIDO);
        return SITIO + "/#compartido=" + Uri.encode(limpio);
    }

    private void revisarPortapapeles() {
        if (!estaEnNuestroSitio()) return;
        sitio.evaluateJavascript("localStorage.getItem('sg-portapapeles')", valor -> {
            if ("\"si\"".equals(valor)) leerPortapapeles();
        });
    }

    private boolean traeTexto(ClipDescription descripcion) {
        return descripcion != null
                && (descripcion.hasMimeType(ClipDescription.MIMETYPE_TEXT_PLAIN)
                || descripcion.hasMimeType(ClipDescription.MIMETYPE_TEXT_HTML));
    }

    private String textoCopiado(ClipboardManager portapapeles) {
        ClipData copiado = portapapeles.getPrimaryClip();
        if (copiado == null || copiado.getItemCount() == 0) return "";
        CharSequence texto = copiado.getItemAt(0).coerceToText(this);
        return texto == null ? "" : texto.toString().trim();
    }

    private void leerPortapapeles() {
        if (!hasWindowFocus() || !estaEnNuestroSitio()) return;
        ClipboardManager portapapeles = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
        if (portapapeles == null || !portapapeles.hasPrimaryClip()) return;
        ClipDescription descripcion = portapapeles.getPrimaryClipDescription();
        if (!traeTexto(descripcion)) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            long marca = descripcion.getTimestamp();
            if (marca == ultimoCopiado) return;
            ultimoCopiado = marca;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                && descripcion.getClassificationStatus() == ClipDescription.CLASSIFICATION_COMPLETE
                && descripcion.getConfidenceScore(TextClassifier.TYPE_URL) <= 0f) {
            return;
        }

        String limpio = textoCopiado(portapapeles);
        if (limpio.isEmpty() || limpio.length() > MAXIMO_COPIADO || !PARECE_ENLACE.matcher(limpio).find()) return;
        contarAlSitio("sg-portapapeles", JSONObject.quote(limpio));
    }

    private void pegarLoCopiado() {
        ClipboardManager portapapeles = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
        String texto = portapapeles != null && traeTexto(portapapeles.getPrimaryClipDescription())
                ? textoCopiado(portapapeles)
                : "";
        if (texto.length() > MAXIMO_PEGADO) texto = texto.substring(0, MAXIMO_PEGADO);
        contarAlSitio("sg-pegado", JSONObject.quote(texto));
    }

    private void guardar(Uri pedido) {
        String texto = pedido.getQueryParameter("texto");
        if (texto == null) return;
        try (OutputStream salida = new FileOutputStream(archivoPorGuardar())) {
            salida.write(texto.getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            avisar(R.string.no_se_pudo_guardar);
            return;
        }
        Intent donde = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType(Archivo.tipoSeguro(pedido.getQueryParameter("tipo")))
                .putExtra(Intent.EXTRA_TITLE, Archivo.nombreSeguro(pedido.getQueryParameter("nombre")));
        try {
            elegirDondeGuardar.launch(donde);
        } catch (ActivityNotFoundException e) {
            descartarPorGuardar();
            avisar(R.string.sin_app_de_archivos);
        }
    }

    private File archivoPorGuardar() {
        return new File(getCacheDir(), POR_GUARDAR);
    }

    @SuppressWarnings("ResultOfMethodCallIgnored")
    private void descartarPorGuardar() {
        archivoPorGuardar().delete();
    }

    private void escribirEn(Uri destino) {
        try (InputStream entrada = new FileInputStream(archivoPorGuardar());
             OutputStream salida = getContentResolver().openOutputStream(destino)) {
            if (salida == null) throw new IOException();
            byte[] tanda = new byte[8192];
            int leidos;
            while ((leidos = entrada.read(tanda)) != -1) salida.write(tanda, 0, leidos);
            avisar(R.string.guardado);
        } catch (IOException | SecurityException e) {
            avisar(R.string.no_se_pudo_guardar);
        }
    }

    private void imprimir() {
        if (imprimiendo) return;
        imprimiendo = abrirImpresion();
        if (!imprimiendo) avisar(R.string.no_se_pudo_imprimir);
    }

    private boolean abrirImpresion() {
        PrintManager impresion = (PrintManager) getSystemService(PRINT_SERVICE);
        if (impresion == null) return false;
        String nombre = getString(R.string.nombre_impresion);
        try {
            Impresion informe = new Impresion(sitio.createPrintDocumentAdapter(nombre), getCacheDir());
            return impresion.print(nombre, informe, new PrintAttributes.Builder().build()) != null;
        } catch (RuntimeException e) {
            return false;
        }
    }

    private SharedPreferences preferencias() {
        return getSharedPreferences(PREFERENCIAS, MODE_PRIVATE);
    }

    private boolean tienePermisoAvisos() {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
                || ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
    }

    private void configurarAvisos(Uri pedido) {
        SharedPreferences.Editor editor = preferencias().edit().putBoolean("decidido", true);
        boolean alguno = false;
        for (String tema : new String[]{"anuncios", "estafas", "phishguard"}) {
            boolean prendido = "1".equals(pedido.getQueryParameter(tema));
            editor.putBoolean(tema, prendido);
            alguno = alguno || prendido;
        }
        editor.apply();

        if (alguno && !tienePermisoAvisos()) {
            pedirPermisoAvisos.launch(Manifest.permission.POST_NOTIFICATIONS);
            return;
        }
        aplicarTemas();
        responderAvisos();
    }

    private void aplicarTemas() {
        SharedPreferences prefs = preferencias();
        boolean permitido = tienePermisoAvisos();
        FirebaseMessaging mensajeria = FirebaseMessaging.getInstance();
        for (String tema : TEMAS) {
            if (permitido && prefs.getBoolean(tema, false)) {
                mensajeria.subscribeToTopic(tema);
            } else {
                mensajeria.unsubscribeFromTopic(tema);
            }
        }
    }

    private void responderAvisos() {
        if (!estaEnNuestroSitio()) return;
        boolean permitido = tienePermisoAvisos();
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener(tarea -> {
            String token = tarea.isSuccessful() ? tarea.getResult() : null;
            if (token != null) preferencias().edit().putString("token", token).apply();
            JSONObject detalle = new JSONObject();
            try {
                detalle.put("permiso", permitido ? "si" : "no");
                if (token != null) detalle.put("token", token);
            } catch (JSONException error) {
                return;
            }
            if (estaEnNuestroSitio()) contarAlSitio("sg-push", detalle.toString());
        });
    }

    private void abrirIngreso(Uri direccion) {
        boolean claro = CLARO.equals(preferencias().getString(TEMA, null));
        CustomTabColorSchemeParams colores = new CustomTabColorSchemeParams.Builder()
                .setToolbarColor(ContextCompat.getColor(this, claro ? R.color.fondo_claro : R.color.fondo_oscuro))
                .build();
        CustomTabsIntent ventana = new CustomTabsIntent.Builder()
                .setColorScheme(claro ? CustomTabsIntent.COLOR_SCHEME_LIGHT : CustomTabsIntent.COLOR_SCHEME_DARK)
                .setDefaultColorSchemeParams(colores)
                .setUrlBarHidingEnabled(false)
                .setShareState(CustomTabsIntent.SHARE_STATE_OFF)
                .build();
        try {
            ventana.launchUrl(this, direccion);
        } catch (ActivityNotFoundException e) {
            avisar(R.string.sin_navegador);
        }
    }

    private String direccionDeVuelta(Intent intento) {
        if (intento == null || !Intent.ACTION_VIEW.equals(intento.getAction())) return null;
        Uri vuelta = intento.getData();
        if (!esNuestroSitio(vuelta) || !Destinos.VUELTA_DEL_INGRESO.equals(vuelta.getPath())) return null;
        String datos = vuelta.getEncodedQuery();
        return SITIO + "/ingresar" + (datos != null ? "?" + datos : "");
    }

    private String direccionDeAviso(Intent intento) {
        if (intento == null) return null;
        String ruta = Avisos.rutaSegura(intento.getStringExtra(Avisos.EXTRA_RUTA));
        return ruta != null ? SITIO + ruta : null;
    }

    private boolean pideCamara(PermissionRequest request) {
        for (String recurso : request.getResources()) {
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(recurso)) return true;
        }
        return false;
    }

    private boolean abrirAfuera(Uri uri) {
        boolean esIntento = "intent".equalsIgnoreCase(uri.getScheme());
        try {
            Intent intento = esIntento
                    ? Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME)
                    : new Intent(Intent.ACTION_VIEW, uri);
            intento.addCategory(Intent.CATEGORY_BROWSABLE);
            intento.setComponent(null);
            intento.setSelector(null);
            startActivity(intento);
        } catch (URISyntaxException | RuntimeException e) {
            if (Destinos.esWeb(uri.getScheme())) return false;
            avisar(R.string.sin_app_para_abrir);
        }
        return true;
    }

    private void guardarDescarga(String url, String userAgent, String contentDisposition, String mimeType) {
        if (url == null || url.startsWith("blob:") || url.startsWith("data:")) return;
        DownloadManager manager = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
        if (manager == null) {
            abrirAfuera(Uri.parse(url));
            return;
        }
        String nombre = URLUtil.guessFileName(url, contentDisposition, mimeType);
        try {
            DownloadManager.Request pedido = new DownloadManager.Request(Uri.parse(url));
            pedido.setMimeType(mimeType);
            pedido.addRequestHeader("User-Agent", userAgent);
            String cookie = CookieManager.getInstance().getCookie(url);
            if (cookie != null) pedido.addRequestHeader("Cookie", cookie);
            pedido.setTitle(nombre);
            pedido.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                pedido.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, nombre);
            } else {
                pedido.setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, nombre);
            }
            manager.enqueue(pedido);
            avisar(R.string.bajando);
        } catch (RuntimeException e) {
            abrirAfuera(Uri.parse(url));
        }
    }

    @Override
    public void onConfigurationChanged(Configuration nueva) {
        super.onConfigurationChanged(nueva);
        if (sitio == null) return;
        sitio.getSettings().setTextZoom(Math.round(nueva.fontScale * 100));
        sitio.requestLayout();
    }

    @Override
    protected void onNewIntent(Intent intento) {
        super.onNewIntent(intento);
        setIntent(intento);
        String pedida = direccionPedida(intento);
        if (pedida == null) return;
        if (sitio == null) {
            reabrir(pedida);
        } else if (pedida.equals(direccionDeVuelta(intento)) && seVeNuestroSitio()) {
            reemplazar(pedida);
        } else {
            cargar(pedida);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean foco) {
        super.onWindowFocusChanged(foco);
        if (foco) revisarPortapapeles();
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (sitio == null && aviso.getVisibility() != View.VISIBLE) reabrir(ultimaDireccion);
    }

    @Override
    protected void onPause() {
        if (sitio != null) sitio.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        imprimiendo = false;
        if (sitio != null) sitio.onResume();
    }

    @Override
    protected void onDestroy() {
        if (sitio != null) {
            sitio.stopLoading();
            soltarSitio();
        }
        super.onDestroy();
    }
}

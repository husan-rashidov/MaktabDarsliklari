/* ============================================================
   PDF fayllar qayerdan o'qilishi.

   Lokalda ishlaganda  -> "./"   (fayllar loyiha papkasida)
   Vercel/productionda -> storage bucket ning public URL i,
                          oxirida albatta "/" bilan.

   Masalan:
     window.PDF_BASE = "https://pub-xxxx.r2.dev/";
   ============================================================ */
window.PDF_BASE = "./";

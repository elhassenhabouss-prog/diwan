/// <reference types="vitest/config" />
import{defineConfig}from'vite';
import react from'@vitejs/plugin-react';
import{VitePWA}from'vite-plugin-pwa';
export default defineConfig({
  base:'./',
  server:{port:5173,strictPort:true},
  build:{target:'es2022',chunkSizeWarningLimit:900},
  worker:{format:'es'},
  test:{include:['tests/**/*.test.ts']},
  plugins:[react(),VitePWA({
    registerType:'prompt',injectRegister:false,
    includeAssets:['icons/*.png','icons/*.svg'],
    manifest:{
      name:'دِيوَان | في رحاب البيان العربي',short_name:'دِيوَان',description:'منصة الأدب العربي: الشعر والشعراء والعصور وكتب التراث، بنصوص موثقة المصدر.',
      lang:'ar',dir:'rtl',start_url:'./',scope:'./',display:'standalone',background_color:'#0E1C17',theme_color:'#172C25',categories:['books','education'],
      icons:[{src:'icons/icon-192.png',sizes:'192x192',type:'image/png'},{src:'icons/icon-512.png',sizes:'512x512',type:'image/png'},{src:'icons/maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}],
      shortcuts:[{name:'البحث',url:'./#/search'},{name:'محبرتي',url:'./#/ink'},{name:'الحفظ',url:'./#/memo'}],
    },
    workbox:{
      globPatterns:['**/*.{js,mjs,css,html,woff2}','content/catalog.json','img/*-s.webp'],
      globIgnores:['**/wasitilib*','**/dunes*'],
      maximumFileSizeToCacheInBytes:6e6,cleanupOutdatedCaches:true,
      // ملفات المحتوى تحمل رقم إصدار في عنوانها، فلا تُطلب من الشبكة إلا مرة واحدة
      runtimeCaching:[{urlPattern:({url})=>/\/(content|img)\//.test(url.pathname),handler:'CacheFirst',options:{cacheName:'diwan-content',cacheableResponse:{statuses:[200]}}}],
    },
  })],
});

/**
 * What the app says when files of its installation are missing and it cannot open (boot.mjs): its message, its detail
 * ({folder}: where VideoLook is installed), the line naming what is missing, and its two buttons, by the app's language.
 */
export const INSTALL_INCOMPLETE_WORDS = {
  en: {
    message: 'VideoLook is not fully installed',
    detail: 'Some of its files are missing from {folder}, so it cannot open. Install VideoLook again: your projects, conversations and settings stay as they are.\n\nThis happens when an installation or update is cut short, for one by a full disk or a security program.',
    missing: 'Missing: {missing}',
    download: 'Download VideoLook', quit: 'Quit',
  },
  'zh-CN': {
    message: 'VideoLook 没有安装完整',
    detail: '{folder} 里缺少 VideoLook 的一些文件，所以打不开。重新安装一次 VideoLook 就好，你的工程、对话和设置都会保留。\n\n安装或更新中途被打断时会这样，比如磁盘空间不足，或被安全软件拦下。',
    missing: '缺少：{missing}',
    download: '下载 VideoLook', quit: '退出',
  },
  es: {
    message: 'VideoLook no está instalado por completo',
    detail: 'Faltan algunos de sus archivos en {folder}, así que no puede abrirse. Vuelve a instalar VideoLook: tus proyectos, conversaciones y ajustes se conservan.\n\nPasa cuando una instalación o una actualización se interrumpe, por ejemplo por falta de espacio en el disco o por un programa de seguridad.',
    missing: 'Falta: {missing}',
    download: 'Descargar VideoLook', quit: 'Salir',
  },
  ja: {
    message: 'VideoLook のインストールが完了していません',
    detail: '{folder} に VideoLook のファイルの一部がないため、開けません。VideoLook をもう一度インストールしてください。プロジェクト、会話、設定はそのまま残ります。\n\nインストールや更新が途中で止まると起こります。たとえばディスクの空き不足や、セキュリティソフトによるブロックです。',
    missing: '見つからないファイル：{missing}',
    download: 'VideoLook をダウンロード', quit: '終了',
  },
  ko: {
    message: 'VideoLook이 완전히 설치되지 않았어요',
    detail: '{folder}에 VideoLook 파일 일부가 없어서 열 수 없어요. VideoLook을 다시 설치해 주세요. 프로젝트, 대화, 설정은 그대로 남아요.\n\n설치나 업데이트가 중간에 끊기면 이렇게 돼요. 예를 들어 디스크 공간이 부족하거나 보안 프로그램이 막은 경우예요.',
    missing: '없는 파일: {missing}',
    download: 'VideoLook 다운로드', quit: '종료',
  },
};

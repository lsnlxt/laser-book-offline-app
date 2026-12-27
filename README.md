# 激光带来的那些事儿 · 离线 App

一套自适应 H5 的离线外壳：Android APK、Windows EXE、iPhone PWA。三类终端共用同一份内容和离线激活页。

## 目录

- `app/`：激活页、离线激活码校验、App 图标、通用 H5 外壳（`book/` 由构建流程从加密书包注入，不入库）。
- `android/`：Capacitor 7 Android 工程。
- `.github/workflows/android.yml`：用 GitHub Actions 构建 Android Debug APK。
- `.github/workflows/pages.yml`：把同一外壳部署到 GitHub Pages 作为 iPhone PWA。
- `tools/inject_guard.py`：给书中入口页加离线激活守卫。
- `tools/build_sw.py`：生成 PWA 离线缓存 service worker。

## 生成/构建前提

- 书的内容来自 `lsnlxt/laser-book-downloads` 的加密发布包，工作流里通过 `BOOK_ZIP_PASSWORD` secret 解压。
- Android 动作需要仓库 secret：`BOOK_ZIP_PASSWORD`（加密书包密码）。
- PWA 部署到 GitHub Pages，仓库需启用 Pages（Source: GitHub Actions）。

## 激活

离线激活码为 1000 个一批的预生成码；应用只在本地校验激活码散列值，不调用服务器、不发送短信。手机号码在本机登记，不能离线验证其归属。激活码和手机号不是绑定关系；如需更强的一码一机，必须加一次联网校验。

## 输出

- Android：Actions artifact `laser-book-android-debug` / `app-debug.apk`。
- PWA：仓库的 GitHub Pages 站点。
- Windows：由 `.github/workflows/windows.yml` 构建 portable EXE，上传到 v1.0.1 Release。
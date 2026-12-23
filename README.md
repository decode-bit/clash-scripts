# clash-scripts

Clash Verge Rev 与安卓端 FlClash 共用的全局扩展脚本与合并配置（仅保存无敏感信息的配置，不包含任何机场订阅或密钥）。

## 文件说明

- `Script.js`：全局扩展脚本（Clash Verge 与安卓 FlClash 单脚本通用）。
- `Merge.yaml`：Clash Verge 全局合并配置（DNS、Sniffer 与 S302 Hosts 备份注释）。
- `sync.ps1`：仓库与 Clash Verge `profiles/` 目录之间的双向同步脚本。
- `.gitignore`：拦截订阅文件、运行时配置及备份文件，避免误提交敏感信息。

## 日常使用

在仓库目录 `E:\Projects\clash-scripts` 下运行：

```powershell
# 1. 在仓库里改完 Script.js / Merge.yaml 后，同步覆盖到 Clash Verge
.\sync.ps1
# 或显式指定：
.\sync.ps1 deploy

# 2. 如果在 Clash Verge 界面里直接改了配置，拉回仓库查看差异并提交
.\sync.ps1 pull
git diff

# 3. 提交并推送到 GitHub
git add Script.js Merge.yaml
git commit -m "feat: describe your change"
git push
```

> 执行 `.\sync.ps1` 后，记得在 Clash Verge 中刷新或重新应用一次当前订阅使其生效。

# ECharts 示例公开镜像

此仓库复用原有 GitHub Pages 工作流，从 `apache/echarts-examples` 的固定提交自动构建完整静态镜像。

- 上游提交：`88ca004030e999073a15303e5fe32462b8fefae2`
- 构建入口：`build-mirror.js`
- 发布目录：`docs/`
- 发布来源：GitHub Actions
- 网站：`https://xiaozhu-eng.github.io/vue3-signature/`

镜像保留 Apache-2.0 与第三方运行库许可。公开托管意味着任何知道链接的人都可以访问。

如需重新部署，向 `main` 分支提交更新即可触发发布流程。

# texei-sfdx-plugin

[![Version](https://img.shields.io/npm/v/texei-sfdx-plugin.svg)](https://npmjs.org/package/texei-sfdx-plugin)
[![Downloads/week](https://img.shields.io/npm/dw/texei-sfdx-plugin.svg)](https://npmjs.org/package/texei-sfdx-plugin)
[![Downloads/total](https://img.shields.io/npm/dt/texei-sfdx-plugin.svg)](https://npmjs.org/package/texei-sfdx-plugin)
[![GitHub stars](https://img.shields.io/github/stars/texei/texei-sfdx-plugin)](https://gitHub.com/texei/texei-sfdx-plugin/stargazers/)
[![GitHub contributors](https://img.shields.io/github/contributors/texei/texei-sfdx-plugin.svg)](https://github.com/texei/texei-sfdx-plugin/graphs/contributors/)
[![License](https://img.shields.io/npm/l/texei-sfdx-plugin.svg)](https://github.com/texei/texei-sfdx-plugin/blob/master/LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](http://makeapullrequest.com)

Texeï's plugin for sfdx

## Install Plugin

### Install as plugin

Install plugin: `sf plugins install texei-sfdx-plugin`

### Install from source

Install the SF CLI.

Clone the repository: `git clone https://github.com/texei/texei-sfdx-plugin.git`

Install npm modules: `yarn install`

Link the plugin: `sf plugins link ./`

## Commands using a browser

Some commands change settings that have no API, by driving the Salesforce setup pages with a browser ([Puppeteer](https://pptr.dev)):

- `sf texei contractstatus value add`
- `sf texei cpqsettings set`
- `sf texei org contractfieldhistory fix`
- `sf texei sharedactivities enable`
- `sf texei sharingcalc suspend`, `resume` and `recalculate`

Installing the plugin downloads the browser they use. Set `BROWSER_DEBUG=true` to see the browser while a command runs.

### Docker and Alpine Linux

The downloaded browser doesn't run on Alpine Linux, and it needs system libraries that small Docker images don't have. In these cases, install Chromium with the package manager of the image and tell Puppeteer to use it:

```dockerfile
RUN apk add --no-cache chromium nodejs npm

# Don't download a browser when installing the plugin, use the one of the image
ENV PUPPETEER_SKIP_DOWNLOAD="true"
ENV PUPPETEER_EXECUTABLE_PATH="/usr/bin/chromium-browser"
```

Both variables must be set before installing the plugin. The path of Chromium depends on the image: check it with `which chromium chromium-browser`.

## Documentation

https://texei.github.io/texei-sfdx-plugin

<!-- commands -->

<!-- commandsstop -->

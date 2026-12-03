'use strict';

const path = require('path');
const { ipcRenderer } = require('electron');
const { ipcAsync } = require('@getflywheel/local/renderer');

const { IPC } = require('./constants');
const createComponents = require('./renderer/components');
const createSiteMarks = require('./renderer/siteMarks');

const NEW_SITE_ROUTE = '/main/cloudways-pull';

module.exports = function CloudwaysConnectRenderer(context) {
	const { React, ReactRouter, hooks } = context;
	const h = React.createElement;
	const { CloudwaysPanel, HeaderButtons, NewSitePage } = createComponents(context);

	// Logo mark next to linked sites in Local's sites list (see siteMarks.js for the cross-add-on convention).
	const marks = createSiteMarks({
		hostKey: 'cloudways',
		label: 'Cloudways',
		iconPath: path.join(__dirname, '..', 'icon.svg'),
		color: '#3039b8',
		fetchLinked: () => ipcAsync(IPC.LINKED_SITES),
	});
	ipcRenderer.on(IPC.STATE_CHANGED, () => marks.refresh());
	marks.start();

	/** Tools tab entry: the host name, with a check while this site is linked. */
	function ToolsMenuLabel({ siteId }) {
		const isLinked = marks.useLinked(React, siteId);
		return h('span', { className: 'CWConnect_MenuLabel' },
			'Cloudways',
			isLinked ? h('svg', {
				className: 'CWConnect_LinkedCheck',
				viewBox: '0 0 16 16',
				role: 'img',
				'aria-label': 'Linked',
			}, h('title', null, 'Linked'), h('path', { d: 'M3.5 8.5l3 3 6-7', fill: 'none' })) : null);
	}

	hooks.addContent('stylesheets', () => h('link', {
		key: 'cloudways-connect-styles',
		rel: 'stylesheet',
		href: path.join(__dirname, 'renderer', 'styles.css'),
	}));

	// A "Cloudways" entry under the site's Tools tab: account connection, linking, and push/pull options.
	hooks.addFilter('siteInfoToolsItem', (items, { routeChildrenProps } = {}) => [
		...items,
		{
			path: '/cloudways-connect',
			menuItem: h(ToolsMenuLabel, { siteId: routeChildrenProps && routeChildrenProps.site && routeChildrenProps.site.id }),
			render: () => h(CloudwaysPanel, {
				site: routeChildrenProps && routeChildrenProps.site,
				siteStatus: routeChildrenProps && routeChildrenProps.siteStatus,
			}),
		},
	]);

	// "Cloudways: Pull / Push" buttons in the site header, next to Local Connect's own push/pull buttons.
	hooks.addContent('SiteInfo_Top_TopRight', (site, siteStatus) => h(HeaderButtons, {
		key: 'cloudways-connect-buttons',
		site,
		siteStatus,
	}));

	// "Pull from Cloudways" in Local's Create a site wizard. The option key is the route Continue navigates to.
	hooks.addFilter('CreateSite:RadioOptions', (options) => ({
		...options,
		[NEW_SITE_ROUTE.replace(/^\/main\//, '')]: {
			label: 'Pull from Cloudways',
			content: 'Create a new Local site from a Cloudways WordPress app, files and database.',
		},
	}));

	hooks.addContent('routes[main]', () => h(ReactRouter.Route, {
		key: 'cloudways-connect-new-site',
		path: NEW_SITE_ROUTE,
		render: ({ history }) => h(NewSitePage, { history }),
	}));
};

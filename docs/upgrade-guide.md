---
title: Upgrade Guide
description: Upgrade Laravel Cross Eloquent Search for Laravel PHP from version 1 to 2, or from version 2 to 3.
---

# Upgrade Guide

This guide covers the major versions of Laravel Cross Eloquent Search for Laravel PHP. Cross Model Search for Laravel Rust and Laravel Go follows the version 3 API. It is in beta, and this guide will list its breaking changes before 1.0.

## Upgrading To 3.0 From 2.x {#upgrading-from-v2-to-v3}

* The `get` method has been renamed to `search`.
* The `addWhen` method has been removed in favor of [`when`](/searching#conditional-clauses).
* The results are sorted by the *updated* column by default, which is the `updated_at` column in most cases. Models without timestamps are sorted by their primary key.

## Upgrading To 2.0 From 1.x {#upgrading-from-v1-to-v2}

* The `startWithWildcard` method has been renamed to `beginWithWildcard`.
* The default order column is now evaluated by the `getUpdatedAtColumn` method. Previously it was hard-coded to `updated_at`. You may still use [another column](/searching#ordering-by-a-column) to order by.
* The `allowEmptySearchQuery` method and `EmptySearchQueryException` class have been removed, but you may still [get results without searching](/results#getting-results-without-searching).

# Changelog

## [2.8.1](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.8.0...v2.8.1) (2026-12-26)


### Build System

* **deps:** bump vite to 7.3.8 [SECURITY] ([#369](https://github.com/bucketeer-io/javascript-client-sdk/issues/369)) ([c291326](https://github.com/bucketeer-io/javascript-client-sdk/commit/c291326e79a8bbb47fd32cf82381ef3285cdd9d8))

## [2.8.0](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.7.0...v2.8.0) (2026-12-07)


### Features

* add the HOLDOUT evaluation reason ([#366](https://github.com/bucketeer-io/javascript-client-sdk/issues/366)) ([a1d76e0](https://github.com/bucketeer-io/javascript-client-sdk/commit/a1d76e0f375feb07b7f2422bfcdcb3720aa216e7))
* export BKTException type and exception classes ([#356](https://github.com/bucketeer-io/javascript-client-sdk/issues/356)) ([22ef1df](https://github.com/bucketeer-io/javascript-client-sdk/commit/22ef1df29b63251d08ce0bb9e5041ac417b96278))


### Bug Fixes

* catch errors from evaluation update listeners ([#361](https://github.com/bucketeer-io/javascript-client-sdk/issues/361)) ([0cc989c](https://github.com/bucketeer-io/javascript-client-sdk/commit/0cc989cdf6a547952e216b10c5a30fcaeb9edd25))
* keep the client working when the evaluation storage fails ([#359](https://github.com/bucketeer-io/javascript-client-sdk/issues/359)) ([16e2fc6](https://github.com/bucketeer-io/javascript-client-sdk/commit/16e2fc667e7bb94ddf13ecdd5129e5ef79d87c68))
* start the stream or poller after the first fetch, like mobile SDKs ([#364](https://github.com/bucketeer-io/javascript-client-sdk/issues/364)) ([dcb35c7](https://github.com/bucketeer-io/javascript-client-sdk/commit/dcb35c7b7101bc8349be89c0eaaa8701184782ab))
* **streaming:** give up on streams that only send a server error event ([#362](https://github.com/bucketeer-io/javascript-client-sdk/issues/362)) ([43b392e](https://github.com/bucketeer-io/javascript-client-sdk/commit/43b392eb23385d755ff8cd8a7c553e1f0e07aaef))


### Miscellaneous

* **example:** add polling/streaming mode toggle and status panel ([#349](https://github.com/bucketeer-io/javascript-client-sdk/issues/349)) ([1df1221](https://github.com/bucketeer-io/javascript-client-sdk/commit/1df1221e3daa57d9e2ed393061595d7e4c7fa371))


### Build System

* **deps:** bump build-patch group to v7.3.7 [SECURITY] ([#353](https://github.com/bucketeer-io/javascript-client-sdk/issues/353)) ([43268af](https://github.com/bucketeer-io/javascript-client-sdk/commit/43268afd7a61b6fc72da7b5767b4be5bf2a30bcf))

## [2.7.0](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.6.1...v2.7.0) (2026-10-09)


### Features

* support SSE for update evaluation ([#333](https://github.com/bucketeer-io/javascript-client-sdk/issues/333)) ([263231d](https://github.com/bucketeer-io/javascript-client-sdk/commit/263231d1c4c5ee99d4b1fe15d1d05ef63e42ef82))


### Bug Fixes

* **client:** clear evaluation update listeners on destroy ([#338](https://github.com/bucketeer-io/javascript-client-sdk/issues/338)) ([2d91a58](https://github.com/bucketeer-io/javascript-client-sdk/commit/2d91a58dc13eab1bea67883d9fd0f45790e654f8))
* keep userAttributesUpdated when a poll reply is skipped as stale ([#352](https://github.com/bucketeer-io/javascript-client-sdk/issues/352)) ([8e2b47e](https://github.com/bucketeer-io/javascript-client-sdk/commit/8e2b47e375350c9304c61ea71fa20aeb8fd887f9))
* **lifecycle:** close a destroy-during-init page-lifecycle race ([#336](https://github.com/bucketeer-io/javascript-client-sdk/issues/336)) ([eb9a6ec](https://github.com/bucketeer-io/javascript-client-sdk/commit/eb9a6ecccacd817be455986a4143816cff29385c))
* **scheduler:** stop event flush loop from resurrecting after stop() ([#337](https://github.com/bucketeer-io/javascript-client-sdk/issues/337)) ([c04d175](https://github.com/bucketeer-io/javascript-client-sdk/commit/c04d175f8e917511ff9c43ac64521005e4f76b4b))
* **streaming:** correct stream_evaluations endpoint path ([#348](https://github.com/bucketeer-io/javascript-client-sdk/issues/348)) ([1168f37](https://github.com/bucketeer-io/javascript-client-sdk/commit/1168f37fdbc657489bac912b5a6c9aacf37e11fd))
* **streaming:** make polling fallback unconditional ([#347](https://github.com/bucketeer-io/javascript-client-sdk/issues/347)) ([cc059ac](https://github.com/bucketeer-io/javascript-client-sdk/commit/cc059acf4fe41c32be71b8184d84542ed685b4fd))
* **streaming:** reclassify body-dependent 4xx statuses (400, 413, 422) ([#343](https://github.com/bucketeer-io/javascript-client-sdk/issues/343)) ([c3798d8](https://github.com/bucketeer-io/javascript-client-sdk/commit/c3798d87241382437714dd5f13d462c674d4f5f7))


### Miscellaneous

* **example:** improve example app for more easy testing ([#321](https://github.com/bucketeer-io/javascript-client-sdk/issues/321)) ([d242d5a](https://github.com/bucketeer-io/javascript-client-sdk/commit/d242d5a16ab348943e8aaf564484ac56db371d41))


### Build System

* **deps:** bump build-patch ([#344](https://github.com/bucketeer-io/javascript-client-sdk/issues/344)) ([3c0f8d8](https://github.com/bucketeer-io/javascript-client-sdk/commit/3c0f8d84c5a0f7138bd6d14854076b35b75276f7))
* **deps:** bump build-patch group to v7.3.5 [SECURITY] ([#330](https://github.com/bucketeer-io/javascript-client-sdk/issues/330)) ([c2d82fc](https://github.com/bucketeer-io/javascript-client-sdk/commit/c2d82fcc52bc8bfdd3199ca117960ca28f1b398b))

## [2.6.1](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.6.0...v2.6.1) (2026-05-13)


### Bug Fixes

* fall back when id_generator return wrong uuidv4 ([#320](https://github.com/bucketeer-io/javascript-client-sdk/issues/320)) ([b6ed405](https://github.com/bucketeer-io/javascript-client-sdk/commit/b6ed40502dce0e6216d2e70cb00807198a0ae633))
* latency metrics should reflect only the most recent (final) network request attempt ([#325](https://github.com/bucketeer-io/javascript-client-sdk/issues/325)) ([15aad25](https://github.com/bucketeer-io/javascript-client-sdk/commit/15aad2507b7468879f8f41955bcedb2440301dec))
* measure latencySecond with monotonic high-resolution clock ([#322](https://github.com/bucketeer-io/javascript-client-sdk/issues/322)) ([2c21376](https://github.com/bucketeer-io/javascript-client-sdk/commit/2c21376f6b011d5adaa5dbca5448d8504dc8ea46))


### Build System

* **deps:** bump build-minor ([#323](https://github.com/bucketeer-io/javascript-client-sdk/issues/323)) ([0ac3bdf](https://github.com/bucketeer-io/javascript-client-sdk/commit/0ac3bdf697e87af194a16d4470a338b652eeba5c))
* **deps:** bump build-patch group to v7.3.2 [SECURITY] ([#318](https://github.com/bucketeer-io/javascript-client-sdk/issues/318)) ([94684ec](https://github.com/bucketeer-io/javascript-client-sdk/commit/94684ec75ebb42a6dfbd16acdbf6df673f0d322c))
* **deps:** bump Node.js to v22.22.2 ([#316](https://github.com/bucketeer-io/javascript-client-sdk/issues/316)) ([f63a3c7](https://github.com/bucketeer-io/javascript-client-sdk/commit/f63a3c7416c9053f049ac24016a3e50cadd91331))

## [2.6.0](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.5.0...v2.6.0) (2026-03-01)


### Features

* add detailed reason error types ([#307](https://github.com/bucketeer-io/javascript-client-sdk/issues/307)) ([7d691ef](https://github.com/bucketeer-io/javascript-client-sdk/commit/7d691ef3f296823805a4d5742bc6443bed076b19))


### Build System

* **deps:** bump build-minor ([#302](https://github.com/bucketeer-io/javascript-client-sdk/issues/302)) ([68cac2f](https://github.com/bucketeer-io/javascript-client-sdk/commit/68cac2fa85e791860e594f03f464dc3f313c86e7))
* **deps:** bump build-minor ([#310](https://github.com/bucketeer-io/javascript-client-sdk/issues/310)) ([5dcf31b](https://github.com/bucketeer-io/javascript-client-sdk/commit/5dcf31bafe3f365d9402cd786a81fa9408b0189b))
* **deps:** bump build-minor ([#311](https://github.com/bucketeer-io/javascript-client-sdk/issues/311)) ([902688a](https://github.com/bucketeer-io/javascript-client-sdk/commit/902688a00454418441cc9b58a5fc1cfdaaae19a9))
* **deps:** bump build-patch ([#309](https://github.com/bucketeer-io/javascript-client-sdk/issues/309)) ([e52b5b7](https://github.com/bucketeer-io/javascript-client-sdk/commit/e52b5b79f79a50c04a2029491e1f03d82bc49682))

## [2.5.0](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.4.0...v2.5.0) (2025-12-23)


### Features

* add fixed 5-second evaluation event deduplication ([#298](https://github.com/bucketeer-io/javascript-client-sdk/issues/298)) ([f336314](https://github.com/bucketeer-io/javascript-client-sdk/commit/f3363146275b4f4d67dc1e9b7de6b20a8dbb5270))


### Bug Fixes

* duplicate event submissions when sendEvents is called multiple times concurrently ([#296](https://github.com/bucketeer-io/javascript-client-sdk/issues/296)) ([3d582f8](https://github.com/bucketeer-io/javascript-client-sdk/commit/3d582f8ba308352c918b2668495e59c002017607))


### Miscellaneous

* add new source ID for OpenFeature React providers ([#295](https://github.com/bucketeer-io/javascript-client-sdk/issues/295)) ([5583179](https://github.com/bucketeer-io/javascript-client-sdk/commit/5583179560968a03e09efea896b1ccbf0bb6532e))


### Build System

* bump @typescript-eslint/eslint-plugin from 8.41.0 to 8.46.3 ([#284](https://github.com/bucketeer-io/javascript-client-sdk/issues/284)) ([556783b](https://github.com/bucketeer-io/javascript-client-sdk/commit/556783b0d8b3146b7a5f92185bd0479493b776c3))
* bump @typescript-eslint/parser from 8.41.0 to 8.46.3 ([#279](https://github.com/bucketeer-io/javascript-client-sdk/issues/279)) ([dcfa5b4](https://github.com/bucketeer-io/javascript-client-sdk/commit/dcfa5b4f160afc4e4a9c59289994b83936717049))
* bump happy-dom in the test-dependencies group across 1 directory ([#283](https://github.com/bucketeer-io/javascript-client-sdk/issues/283)) ([8b4ec4e](https://github.com/bucketeer-io/javascript-client-sdk/commit/8b4ec4eeddcef24e16072b8119cef75cf4bf8983))
* bump the build-patch group with 2 updates ([#275](https://github.com/bucketeer-io/javascript-client-sdk/issues/275)) ([088ba8c](https://github.com/bucketeer-io/javascript-client-sdk/commit/088ba8cf86e5ca3033f03c42fd6632a2a7ed608a))
* **deps:** bump build-minor ([#292](https://github.com/bucketeer-io/javascript-client-sdk/issues/292)) ([030f1bc](https://github.com/bucketeer-io/javascript-client-sdk/commit/030f1bc1f6fcac1b070ee729132928d8930c56d3))

## [2.4.0](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.3.1...v2.4.0) (2025-10-22)


### Features

* add auto page lifecycle for flushing events to prevent data loss ([#271](https://github.com/bucketeer-io/javascript-client-sdk/issues/271)) ([9c4b6e5](https://github.com/bucketeer-io/javascript-client-sdk/commit/9c4b6e550d488c755eeeb639b2b5cc9b3f52fd92))


### Bug Fixes

* cache is not being updated after the second poll in some cases ([#268](https://github.com/bucketeer-io/javascript-client-sdk/issues/268)) ([a190e12](https://github.com/bucketeer-io/javascript-client-sdk/commit/a190e126166bc088d121f0c1f1a79ea841481e0d))


### Miscellaneous

* auto retry on deployment-related 499 errors ([#265](https://github.com/bucketeer-io/javascript-client-sdk/issues/265)) ([e924bff](https://github.com/bucketeer-io/javascript-client-sdk/commit/e924bffd5e35f7461fbff0f27f6e0ed185f999b6))


### Build System

* bump @types/node from 22.17.0 to 22.17.2 in the build-patch group ([#253](https://github.com/bucketeer-io/javascript-client-sdk/issues/253)) ([085fc14](https://github.com/bucketeer-io/javascript-client-sdk/commit/085fc148a4b8861b69ccd5b0d0d4cb3ae2c1c90d))
* bump msw from 2.10.5 to 2.11.1 in the test-dependencies group ([#254](https://github.com/bucketeer-io/javascript-client-sdk/issues/254)) ([5013dff](https://github.com/bucketeer-io/javascript-client-sdk/commit/5013dff8dfa8781d49622be67c0d5d0498d9834c))
* bump the build-minor group with 4 updates ([#255](https://github.com/bucketeer-io/javascript-client-sdk/issues/255)) ([a53b5b5](https://github.com/bucketeer-io/javascript-client-sdk/commit/a53b5b5d0238fc6de756a2e4ced93da35bd473fd))
* bump the test-dependencies group with 2 updates ([#260](https://github.com/bucketeer-io/javascript-client-sdk/issues/260)) ([a5bae13](https://github.com/bucketeer-io/javascript-client-sdk/commit/a5bae13642dd55b34c845cbfc71d922b5724d707))
* bump the test-dependencies group with 3 updates ([#267](https://github.com/bucketeer-io/javascript-client-sdk/issues/267)) ([240da3a](https://github.com/bucketeer-io/javascript-client-sdk/commit/240da3a5d3e15cddd7bca50a0e6d8e5fc6d63410))
* **deps-dev:** bump the build-patch group with 2 updates ([#246](https://github.com/bucketeer-io/javascript-client-sdk/issues/246)) ([679dd83](https://github.com/bucketeer-io/javascript-client-sdk/commit/679dd83388937a7cd6c1023252c5ead6bfa6e834))
* **deps-dev:** bump the test-dependencies group with 2 updates ([#245](https://github.com/bucketeer-io/javascript-client-sdk/issues/245)) ([f0c2bf7](https://github.com/bucketeer-io/javascript-client-sdk/commit/f0c2bf7e96533e06ac5e68dc09ab28e8f54067ab))

## [2.3.1](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.3.0...v2.3.1) (2025-08-07)

### Bug Fixes

- prevent undefined from overriding defaults in defineBKTConfig ([#236](https://github.com/bucketeer-io/javascript-client-sdk/issues/236)) ([356cf86](https://github.com/bucketeer-io/javascript-client-sdk/commit/356cf86aabf4ea7aeea8a145c5bd03cd15230325))

### Build System

- **deps:** lock file maintenance ([#235](https://github.com/bucketeer-io/javascript-client-sdk/issues/235)) ([cc2c5bf](https://github.com/bucketeer-io/javascript-client-sdk/commit/cc2c5bf09e92baa6169f2ab5b06a044864dd4b64))
- **deps:** update all non-major dependencies ([#231](https://github.com/bucketeer-io/javascript-client-sdk/issues/231)) ([46f2e98](https://github.com/bucketeer-io/javascript-client-sdk/commit/46f2e98a07f4aff6c2a81737e9c92d4b913d033e))

## [2.3.0](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.2.5...v2.3.0) (2025-07-31)

### Features

- support for the React Native environment ([#223](https://github.com/bucketeer-io/javascript-client-sdk/issues/223)) ([9825060](https://github.com/bucketeer-io/javascript-client-sdk/commit/98250609322901f6201569da0d07f304d2f93dec))

### Miscellaneous

- change BTKStorage interface to be async ([#226](https://github.com/bucketeer-io/javascript-client-sdk/issues/226)) ([d44082a](https://github.com/bucketeer-io/javascript-client-sdk/commit/d44082a1e22dbcf2d50842284a3b9ae08b23c099))

### Build System

- **deps:** lock file maintenance ([#225](https://github.com/bucketeer-io/javascript-client-sdk/issues/225)) ([6755cff](https://github.com/bucketeer-io/javascript-client-sdk/commit/6755cffa90e25f508f73759369c419888b185530))
- **deps:** update all major dependencies ([#229](https://github.com/bucketeer-io/javascript-client-sdk/issues/229)) ([8dabc5e](https://github.com/bucketeer-io/javascript-client-sdk/commit/8dabc5e285b71a0be68f9be0f362380baa5ca1b1))
- **deps:** update all non-major dependencies ([#227](https://github.com/bucketeer-io/javascript-client-sdk/issues/227)) ([dd279b1](https://github.com/bucketeer-io/javascript-client-sdk/commit/dd279b17c0b0be7295e1a61893c10edecbcfaa0b))

## [2.2.5](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.2.4...v2.2.5) (2025-06-17)

### Miscellaneous

- allow set the wrapper SDK version & SourceId ([#224](https://github.com/bucketeer-io/javascript-client-sdk/issues/224)) ([47db9b1](https://github.com/bucketeer-io/javascript-client-sdk/commit/47db9b19046e4552c8eb05620172fe5d8e288e44))

### Build System

- **deps:** lock file maintenance ([#214](https://github.com/bucketeer-io/javascript-client-sdk/issues/214)) ([1624159](https://github.com/bucketeer-io/javascript-client-sdk/commit/1624159b1f8bbcd7bb2e9d7107b890fb5f5e3ba3))
- **deps:** update all non-major dependencies ([#216](https://github.com/bucketeer-io/javascript-client-sdk/issues/216)) ([07ec455](https://github.com/bucketeer-io/javascript-client-sdk/commit/07ec455da4cdace9e02d4fcb0619bca616a97528))
- **deps:** update all non-major dependencies ([#221](https://github.com/bucketeer-io/javascript-client-sdk/issues/221)) ([072c23c](https://github.com/bucketeer-io/javascript-client-sdk/commit/072c23cec1b4cb71a5ccb9238bceeea7ce8beeec))
- **deps:** update dependency vite to v6.0.13 [SECURITY] ([#215](https://github.com/bucketeer-io/javascript-client-sdk/issues/215)) ([0b2403a](https://github.com/bucketeer-io/javascript-client-sdk/commit/0b2403a4bea15ab402f72ac2fef4747df2d409eb))

## [2.2.4](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.2.3...v2.2.4) (2025-03-05)

### Build System

- **deps:** lock file maintenance ([#201](https://github.com/bucketeer-io/javascript-client-sdk/issues/201)) ([7a51293](https://github.com/bucketeer-io/javascript-client-sdk/commit/7a51293f73f9d43d958730e3b45a05fdb0283e06))
- **deps:** update dependencies ([#210](https://github.com/bucketeer-io/javascript-client-sdk/issues/210)) ([55c5ea4](https://github.com/bucketeer-io/javascript-client-sdk/commit/55c5ea4e7b98bd2a41391fa968b3a23e2f61cc25))
- **example:** update dependencies ([#213](https://github.com/bucketeer-io/javascript-client-sdk/issues/213)) ([888eb80](https://github.com/bucketeer-io/javascript-client-sdk/commit/888eb804deb8d491bf62fe8d5dfe57667b4fe47c))

## [2.2.3](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.2.2...v2.2.3) (2025-01-07)

### Miscellaneous

- **deps:** lock file maintenance ([#195](https://github.com/bucketeer-io/javascript-client-sdk/issues/195)) ([f31fa11](https://github.com/bucketeer-io/javascript-client-sdk/commit/f31fa119d79c54c1639567c6f28a817b8311a0dd))

### Build System

- **deps:** update all major dependencies ([#199](https://github.com/bucketeer-io/javascript-client-sdk/issues/199)) ([6fe3017](https://github.com/bucketeer-io/javascript-client-sdk/commit/6fe30173baf5d8d4497862fe1f2eabce78d129ce))
- **deps:** update all non-major dependencies ([#197](https://github.com/bucketeer-io/javascript-client-sdk/issues/197)) ([5248238](https://github.com/bucketeer-io/javascript-client-sdk/commit/5248238f2101d37acc69eaf946d73b1b5edacb5e))

## [2.2.2](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.2.1...v2.2.2) (2024-12-03)

### Bug Fixes

- skip generating error events for unauthorized or forbidden errors ([#188](https://github.com/bucketeer-io/javascript-client-sdk/issues/188)) ([0c48090](https://github.com/bucketeer-io/javascript-client-sdk/commit/0c4809031e8b73cc35d8f7a4176763ae3d9083bd))

### Build System

- **deps:** lock file maintenance ([#189](https://github.com/bucketeer-io/javascript-client-sdk/issues/189)) ([42099c5](https://github.com/bucketeer-io/javascript-client-sdk/commit/42099c50f0c0dd8696eb1bbf662a84b4e0ea048d))
- **deps:** update all non-major dependencies ([#192](https://github.com/bucketeer-io/javascript-client-sdk/issues/192)) ([db6e812](https://github.com/bucketeer-io/javascript-client-sdk/commit/db6e81273cf12665b8a648554113570db3a89fce))
- **deps:** update dependency vite to v6 ([#193](https://github.com/bucketeer-io/javascript-client-sdk/issues/193)) ([75f64c8](https://github.com/bucketeer-io/javascript-client-sdk/commit/75f64c8340a475dff42efc408bb411c66e75a45a))

## [2.2.1](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.2.0...v2.2.1) (2024-11-18)

### Build System

- **deps:** lock file maintenance ([#178](https://github.com/bucketeer-io/javascript-client-sdk/issues/178)) ([ef1c4a2](https://github.com/bucketeer-io/javascript-client-sdk/commit/ef1c4a289f85c7c61f66f8f0eb9bbfa562a68bbf))
- **deps:** update all major dependencies ([#184](https://github.com/bucketeer-io/javascript-client-sdk/issues/184)) ([9276f56](https://github.com/bucketeer-io/javascript-client-sdk/commit/9276f56a94fcd1f718f26a1a07364344ea1009e9))
- **deps:** update all non-major dependencies ([#182](https://github.com/bucketeer-io/javascript-client-sdk/issues/182)) ([d58b258](https://github.com/bucketeer-io/javascript-client-sdk/commit/d58b25825e51ce1fda2253be37ddb2f73bc435a8))
- **deps:** update dependency happy-dom to v15.10.2 [SECURITY] ([#186](https://github.com/bucketeer-io/javascript-client-sdk/issues/186)) ([66dd0ab](https://github.com/bucketeer-io/javascript-client-sdk/commit/66dd0abf710f013684b5d1c3a191cbd1c57f42bb))
- **deps:** update dependency vite to v5.4.6 [SECURITY] ([#179](https://github.com/bucketeer-io/javascript-client-sdk/issues/179)) ([c83399b](https://github.com/bucketeer-io/javascript-client-sdk/commit/c83399b4d7fcd98674044c9cc5575ef41bb1d9e3))

## [2.2.0](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.1.5...v2.2.0) (2024-09-09)

### Features

- get variation details by variation type ([#155](https://github.com/bucketeer-io/javascript-client-sdk/issues/155)) ([d3f76e2](https://github.com/bucketeer-io/javascript-client-sdk/commit/d3f76e2559924405dc3bdf8b6a123f0de835950a))

### Miscellaneous

- define the exception name explicitly ([#170](https://github.com/bucketeer-io/javascript-client-sdk/issues/170)) ([78eb60c](https://github.com/bucketeer-io/javascript-client-sdk/commit/78eb60cbdceea2c103629d69c7c30b4a9e7790be))

### Build System

- **deps:** lock file maintenance ([#172](https://github.com/bucketeer-io/javascript-client-sdk/issues/172)) ([95e7489](https://github.com/bucketeer-io/javascript-client-sdk/commit/95e748901085335370918c56a012cb777a8d517a))
- **deps:** lock file maintenance ([#160](https://github.com/bucketeer-io/javascript-client-sdk/issues/160)) ([b5ee340](https://github.com/bucketeer-io/javascript-client-sdk/commit/b5ee3404d117ded58b29383d2275347fa4617743))
- **deps:** lock file maintenance ([#169](https://github.com/bucketeer-io/javascript-client-sdk/issues/169)) ([6c9497f](https://github.com/bucketeer-io/javascript-client-sdk/commit/6c9497ff8b67690c5d50fc0d20890a659a618b2d))
- **deps:** update all major dependencies (major) ([#176](https://github.com/bucketeer-io/javascript-client-sdk/issues/176)) ([1b7032b](https://github.com/bucketeer-io/javascript-client-sdk/commit/1b7032bb39633afd71c4953e17126c11bc15370e))
- **deps:** update all non-major dependencies ([#163](https://github.com/bucketeer-io/javascript-client-sdk/issues/163)) ([32d98ee](https://github.com/bucketeer-io/javascript-client-sdk/commit/32d98ee9c01c2cb9a6caf7d0c1160a69789d3cc5))
- **deps:** update all non-major dependencies ([#175](https://github.com/bucketeer-io/javascript-client-sdk/issues/175)) ([f443b8b](https://github.com/bucketeer-io/javascript-client-sdk/commit/f443b8b969aaef43fde4228965a63edcc122fa94))
- export sourcemap file when building ([#171](https://github.com/bucketeer-io/javascript-client-sdk/issues/171)) ([9103328](https://github.com/bucketeer-io/javascript-client-sdk/commit/91033286ad6c54a6e6e5d0a35307763117d2e3d3))

## [2.1.5](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.1.4...v2.1.5) (2024-08-01)

### Bug Fixes

- custom user attributes not being set correctly ([#166](https://github.com/bucketeer-io/javascript-client-sdk/issues/166)) ([c6ff677](https://github.com/bucketeer-io/javascript-client-sdk/commit/c6ff677ad582f2767a3118de3274fa6797a28440))

## [2.1.4](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.1.3...v2.1.4) (2024-05-16)

### Build System

- **deps:** lock file maintenance ([#143](https://github.com/bucketeer-io/javascript-client-sdk/issues/143)) ([6210b55](https://github.com/bucketeer-io/javascript-client-sdk/commit/6210b5514e668041d91cc91d0d698134ad7482d4))
- **deps:** update all non-major dependencies ([#144](https://github.com/bucketeer-io/javascript-client-sdk/issues/144)) ([e11da43](https://github.com/bucketeer-io/javascript-client-sdk/commit/e11da431544d1239499ffcafd1d2c6547ca74131))

### Bug Fixes

- typescript cannot search the type definition ([#147](https://github.com/bucketeer-io/javascript-client-sdk/issues/147)) ([67dba67](https://github.com/bucketeer-io/javascript-client-sdk/commit/67dba67746c98d3ce6bafcae50b8b84bc7ebf2bf))

## [2.1.3](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.1.2...v2.1.3) (2024-04-23)

### Build System

- **deps:** lock file maintenance ([#137](https://github.com/bucketeer-io/javascript-client-sdk/issues/137)) ([f7370bf](https://github.com/bucketeer-io/javascript-client-sdk/commit/f7370bf52a526a0ba541d2969606f8b69aeae741))

### Miscellaneous

- add the source ID to the register events API ([#142](https://github.com/bucketeer-io/javascript-client-sdk/issues/142)) ([f2e2791](https://github.com/bucketeer-io/javascript-client-sdk/commit/f2e27914d618e0b1dc19ac4e17f7fdabb0bfb006))
- make e2e workflow dispatchable ([#140](https://github.com/bucketeer-io/javascript-client-sdk/issues/140)) ([c516820](https://github.com/bucketeer-io/javascript-client-sdk/commit/c516820b6b5ca852ed353915efab025a1a3af055))
- update error metrics report ([#138](https://github.com/bucketeer-io/javascript-client-sdk/issues/138)) ([d4fcd16](https://github.com/bucketeer-io/javascript-client-sdk/commit/d4fcd16542f090f8dfc1584f8a5dcf8702faf750))

### Bug Fixes

- unable capture request error when got a response with status 200 and invalid JSON ([#141](https://github.com/bucketeer-io/javascript-client-sdk/issues/141)) ([0484fb8](https://github.com/bucketeer-io/javascript-client-sdk/commit/0484fb8a40b58272e48f4f6e3513390efaaa1d62))

## [2.1.2](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.1.1...v2.1.2) (2024-04-02)

### Build System

- **deps:** lock file maintenance ([#109](https://github.com/bucketeer-io/javascript-client-sdk/issues/109)) ([d317be2](https://github.com/bucketeer-io/javascript-client-sdk/commit/d317be22bee9a30a366047e0415d1034194c0946))
- **deps:** update all non-major dependencies ([#110](https://github.com/bucketeer-io/javascript-client-sdk/issues/110)) ([9ca51ef](https://github.com/bucketeer-io/javascript-client-sdk/commit/9ca51efb350a7f35f5ac71d872e3af8e3367b41c))
- **deps:** update all non-major dependencies ([#128](https://github.com/bucketeer-io/javascript-client-sdk/issues/128)) ([30230c3](https://github.com/bucketeer-io/javascript-client-sdk/commit/30230c344126d60e82dd78e7ed98448648bdd59a))
- **deps:** update all non-major dependencies ([#132](https://github.com/bucketeer-io/javascript-client-sdk/issues/132)) ([8e0b5f8](https://github.com/bucketeer-io/javascript-client-sdk/commit/8e0b5f807bf9328a784ec460c9e4738bae810912))
- **deps:** update dependency webdriverio to v8.32.0 ([#111](https://github.com/bucketeer-io/javascript-client-sdk/issues/111)) ([62f3798](https://github.com/bucketeer-io/javascript-client-sdk/commit/62f3798d874b52ea08ec0ca75f1e03245b2063ae))
- **deps:** update happy-dom and vite ([#123](https://github.com/bucketeer-io/javascript-client-sdk/issues/123)) ([e2dcf64](https://github.com/bucketeer-io/javascript-client-sdk/commit/e2dcf64363c3df8398230150dd083cee2965e6ce))

### Bug Fixes

- **package:** cannot find module in CommonJS code with HTML/DOM emulation environment ([#135](https://github.com/bucketeer-io/javascript-client-sdk/issues/135)) ([0b4fc38](https://github.com/bucketeer-io/javascript-client-sdk/commit/0b4fc38f62d48180492a138f52b022978f025b13))

## [2.1.1](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.1.0...v2.1.1) (2023-09-20)

### Miscellaneous

- change the event flush interval default setting ([#108](https://github.com/bucketeer-io/javascript-client-sdk/issues/108)) ([364e5bc](https://github.com/bucketeer-io/javascript-client-sdk/commit/364e5bc439da39f87c4fec9bd1a332199d296010))

### Build System

- **deps:** lock file maintenance ([#99](https://github.com/bucketeer-io/javascript-client-sdk/issues/99)) ([0556394](https://github.com/bucketeer-io/javascript-client-sdk/commit/0556394a32f681927615d0e3146e694d302b0b53))
- **deps:** update all non-major dependencies ([#106](https://github.com/bucketeer-io/javascript-client-sdk/issues/106)) ([b8bba6b](https://github.com/bucketeer-io/javascript-client-sdk/commit/b8bba6b4c46c6ca7280e07df22d94611bb0dcbcb))
- **deps:** update typescript-eslint monorepo to v6 ([#102](https://github.com/bucketeer-io/javascript-client-sdk/issues/102)) ([3989cd0](https://github.com/bucketeer-io/javascript-client-sdk/commit/3989cd06a919db02b4d44f34d16d43b2abef7f96))
- **deps:** update vitest ([#107](https://github.com/bucketeer-io/javascript-client-sdk/issues/107)) ([d8cc40d](https://github.com/bucketeer-io/javascript-client-sdk/commit/d8cc40d248a546ffd6ed76c8dbe270b6371fab4f))

## [2.1.0](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.0.2...v2.1.0) (2023-07-24)

### Build System

- **deps:** lock file maintenance ([#73](https://github.com/bucketeer-io/javascript-client-sdk/issues/73)) ([910381e](https://github.com/bucketeer-io/javascript-client-sdk/commit/910381ef2611a2733e2d94d6e139937d3aba28c6))
- **deps:** lock file maintenance ([#86](https://github.com/bucketeer-io/javascript-client-sdk/issues/86)) ([0bf4bf8](https://github.com/bucketeer-io/javascript-client-sdk/commit/0bf4bf87347dbd937d6b20f20faad4012ffa6af0))
- **deps:** lock file maintenance ([#89](https://github.com/bucketeer-io/javascript-client-sdk/issues/89)) ([ceb7c16](https://github.com/bucketeer-io/javascript-client-sdk/commit/ceb7c1671314744d0b62b49d37fc1278bede297c))
- **deps:** update all non-major dependencies ([#76](https://github.com/bucketeer-io/javascript-client-sdk/issues/76)) ([2a2cb40](https://github.com/bucketeer-io/javascript-client-sdk/commit/2a2cb403bb06cecaa90ad306cc4c26164d3f797b))
- **deps:** update all non-major dependencies ([#85](https://github.com/bucketeer-io/javascript-client-sdk/issues/85)) ([643d1f5](https://github.com/bucketeer-io/javascript-client-sdk/commit/643d1f520abf773f787926259a9bf092d7f6c1e3))
- **deps:** update all non-major dependencies ([#97](https://github.com/bucketeer-io/javascript-client-sdk/issues/97)) ([31b490b](https://github.com/bucketeer-io/javascript-client-sdk/commit/31b490b8cf61a6fe85f85c8609325578d7d092e0))
- **deps:** update dependency vite to v4.3.9 [security] ([#78](https://github.com/bucketeer-io/javascript-client-sdk/issues/78)) ([5b00060](https://github.com/bucketeer-io/javascript-client-sdk/commit/5b00060eae7b553858eaa045aba2d866ace7e605))
- **deps:** update vitest ([#75](https://github.com/bucketeer-io/javascript-client-sdk/issues/75)) ([4cd5f3d](https://github.com/bucketeer-io/javascript-client-sdk/commit/4cd5f3d41d201fdd372f91da3f52df92f024527e))

### Miscellaneous

- add the current timeout setting in the TimeoutErrorMetricsEvent ([#94](https://github.com/bucketeer-io/javascript-client-sdk/issues/94)) ([703006a](https://github.com/bucketeer-io/javascript-client-sdk/commit/703006a9c16d63fe957a386eac3b544c560f7ca1))
- add variation name property to BKTEvaluation ([#84](https://github.com/bucketeer-io/javascript-client-sdk/issues/84)) ([fed70a1](https://github.com/bucketeer-io/javascript-client-sdk/commit/fed70a121e647f07b8eda50577452799af948516))
- change not to save the same metrics events ([#88](https://github.com/bucketeer-io/javascript-client-sdk/issues/88)) ([484f02e](https://github.com/bucketeer-io/javascript-client-sdk/commit/484f02e05e2e8b329a8aeb8dffa6635bc21edf03))
- **deps:** lock file maintenance ([#83](https://github.com/bucketeer-io/javascript-client-sdk/issues/83)) ([fe50f9f](https://github.com/bucketeer-io/javascript-client-sdk/commit/fe50f9fd97a9ec50b9a562880f55f2997ed23258))
- **deps:** pin dependency @vitest/utils to v0.31.0 ([#74](https://github.com/bucketeer-io/javascript-client-sdk/issues/74)) ([816e93c](https://github.com/bucketeer-io/javascript-client-sdk/commit/816e93cacf0a4089b761d338fe8060a42686446b))
- **deps:** update dependency cross-fetch to v4 ([#95](https://github.com/bucketeer-io/javascript-client-sdk/issues/95)) ([335921a](https://github.com/bucketeer-io/javascript-client-sdk/commit/335921ade974503ee80f5eb87edea5aeff7b4fa7))
- **deps:** update dependency prettier to v3 ([#96](https://github.com/bucketeer-io/javascript-client-sdk/issues/96)) ([92a3a7f](https://github.com/bucketeer-io/javascript-client-sdk/commit/92a3a7fb99f0ddacac62a3262035fac1efe19261))
- remove unused `internal` BKTStorage ([#90](https://github.com/bucketeer-io/javascript-client-sdk/issues/90)) ([6d600dd](https://github.com/bucketeer-io/javascript-client-sdk/commit/6d600dd4998e2483d0c24aab28cc23bbddb9f33e))

### Features

- support Node.js environment ([#51](https://github.com/bucketeer-io/javascript-client-sdk/issues/51)) ([#81](https://github.com/bucketeer-io/javascript-client-sdk/issues/81)) ([c4f6e32](https://github.com/bucketeer-io/javascript-client-sdk/commit/c4f6e3265f367c46f901ef0ec737f7ecb8bf7f66))

### Performance Improvements

- improve the API response time ([#91](https://github.com/bucketeer-io/javascript-client-sdk/issues/91)) ([ae25249](https://github.com/bucketeer-io/javascript-client-sdk/commit/ae25249d0dbb502fc02e3a08e06e45e319f32be4))

## [2.0.2](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.0.1...v2.0.2) (2023-05-22)

### Miscellaneous

- change metadata key format to snake case ([#72](https://github.com/bucketeer-io/javascript-client-sdk/issues/72)) ([92981f1](https://github.com/bucketeer-io/javascript-client-sdk/commit/92981f19bb95c41573a6bfdfba65e8ae159d71d0))
- **deps:** lock file maintenance ([#71](https://github.com/bucketeer-io/javascript-client-sdk/issues/71)) ([ddf5229](https://github.com/bucketeer-io/javascript-client-sdk/commit/ddf5229d5f1b578c9332a57755ebaa4c8456e7d8))
- set default value for track interface ([#69](https://github.com/bucketeer-io/javascript-client-sdk/issues/69)) ([da69f66](https://github.com/bucketeer-io/javascript-client-sdk/commit/da69f666ab3caac39d8d8b7770b9db9e1e130c29))

## [2.0.1](https://github.com/bucketeer-io/javascript-client-sdk/compare/v2.0.0...v2.0.1) (2023-05-09)

### Miscellaneous

- **deps:** lock file maintenance ([#66](https://github.com/bucketeer-io/javascript-client-sdk/issues/66)) ([b823a8b](https://github.com/bucketeer-io/javascript-client-sdk/commit/b823a8bceba19565c567dfc346dd6fcb333dfbeb))
- **deps:** update all non-major dependencies ([#65](https://github.com/bucketeer-io/javascript-client-sdk/issues/65)) ([7e43f93](https://github.com/bucketeer-io/javascript-client-sdk/commit/7e43f93dcf8c4668734f2aafff444a6ded0ff4e3))
- **deps:** update vitest ([#50](https://github.com/bucketeer-io/javascript-client-sdk/issues/50)) ([87c4ae0](https://github.com/bucketeer-io/javascript-client-sdk/commit/87c4ae069e717d49cd9699fa761095945bfb592b))

## 2.0.0 (2023-04-25)

### Features

- add ApiClient#getEvaluations ([#13](https://github.com/bucketeer-io/javascript-client-sdk/issues/13)) ([ae7c289](https://github.com/bucketeer-io/javascript-client-sdk/commit/ae7c28941936fca16dd340684250bcdbbad5ad92))
- add ApiClient#registerEvents ([#17](https://github.com/bucketeer-io/javascript-client-sdk/issues/17)) ([a2355c2](https://github.com/bucketeer-io/javascript-client-sdk/commit/a2355c2c67d3e9d0aa4f71bc170a6e5ce792dc54))
- add BKTClient ([#29](https://github.com/bucketeer-io/javascript-client-sdk/issues/29)) ([2005bc2](https://github.com/bucketeer-io/javascript-client-sdk/commit/2005bc29d85e2cf345bbe4deade08b784703f6e6))
- add EvaluationStorage ([#21](https://github.com/bucketeer-io/javascript-client-sdk/issues/21)) ([a1bd908](https://github.com/bucketeer-io/javascript-client-sdk/commit/a1bd9081961f2fa40d7f7e9633c362582a637fe0))
- add EventStorage & EventInteractor ([#26](https://github.com/bucketeer-io/javascript-client-sdk/issues/26)) ([6abeec5](https://github.com/bucketeer-io/javascript-client-sdk/commit/6abeec58f5a8d647f99fcd02e8a522061ef164c1))
- add initial setup & BKTConfig ([#1](https://github.com/bucketeer-io/javascript-client-sdk/issues/1)) ([ea38159](https://github.com/bucketeer-io/javascript-client-sdk/commit/ea38159ea9cb387bb3ea9a1cd230ded5ca541203))
- add TaskScheduler ([#35](https://github.com/bucketeer-io/javascript-client-sdk/issues/35)) ([a77a741](https://github.com/bucketeer-io/javascript-client-sdk/commit/a77a741b7d922e6db17182b09add1fa3b40f976a))
- make fetch field of defineBKTConfig optional ([#54](https://github.com/bucketeer-io/javascript-client-sdk/issues/54)) ([1b5b07e](https://github.com/bucketeer-io/javascript-client-sdk/commit/1b5b07e6c5e00084591eb9c3f305ab2babded25c))
- send userAgent as deviceModel ([#31](https://github.com/bucketeer-io/javascript-client-sdk/issues/31)) ([1d33d59](https://github.com/bucketeer-io/javascript-client-sdk/commit/1d33d59c1cf41377db6b2acaded090ab3771ca50))

### Miscellaneous

- add e2e tests ([#38](https://github.com/bucketeer-io/javascript-client-sdk/issues/38)) ([5907e70](https://github.com/bucketeer-io/javascript-client-sdk/commit/5907e7009d6e432ba2e64345c6e05395ded3d566))
- add example ([#41](https://github.com/bucketeer-io/javascript-client-sdk/issues/41)) ([9930e7f](https://github.com/bucketeer-io/javascript-client-sdk/commit/9930e7fa75c12072df6f02314cee1c15a250567e))
- **ci:** add workflows ([#42](https://github.com/bucketeer-io/javascript-client-sdk/issues/42)) ([9fb6852](https://github.com/bucketeer-io/javascript-client-sdk/commit/9fb6852ff36f202754681e678230d06b00715311))
- **ci:** make separate renovate update group for vitest deps ([#47](https://github.com/bucketeer-io/javascript-client-sdk/issues/47)) ([337b8aa](https://github.com/bucketeer-io/javascript-client-sdk/commit/337b8aa2397bbf018fc8cb0be9b9f3b4c5a7c759))
- **deps:** lock file maintenance ([#10](https://github.com/bucketeer-io/javascript-client-sdk/issues/10)) ([9ae3215](https://github.com/bucketeer-io/javascript-client-sdk/commit/9ae3215d26036578b6da2c615e631a10e2c3c895))
- **deps:** lock file maintenance ([#14](https://github.com/bucketeer-io/javascript-client-sdk/issues/14)) ([abc52f9](https://github.com/bucketeer-io/javascript-client-sdk/commit/abc52f9b151b9213092a4ca0ad4207f968c164d8))
- **deps:** lock file maintenance ([#19](https://github.com/bucketeer-io/javascript-client-sdk/issues/19)) ([469f7d9](https://github.com/bucketeer-io/javascript-client-sdk/commit/469f7d9dc5b04a312099f560b5040511caba497f))
- **deps:** lock file maintenance ([#24](https://github.com/bucketeer-io/javascript-client-sdk/issues/24)) ([5c75d85](https://github.com/bucketeer-io/javascript-client-sdk/commit/5c75d85adf0067a46fde1646a93225b32b68749c))
- **deps:** lock file maintenance ([#34](https://github.com/bucketeer-io/javascript-client-sdk/issues/34)) ([7329b0b](https://github.com/bucketeer-io/javascript-client-sdk/commit/7329b0bdba3a49158b4824e5c5411999c136982c))
- **deps:** lock file maintenance ([#45](https://github.com/bucketeer-io/javascript-client-sdk/issues/45)) ([dae8a93](https://github.com/bucketeer-io/javascript-client-sdk/commit/dae8a930b0a997c11442ba03d4cfe9de6f60c233))
- **deps:** lock file maintenance ([#5](https://github.com/bucketeer-io/javascript-client-sdk/issues/5)) ([621cbe5](https://github.com/bucketeer-io/javascript-client-sdk/commit/621cbe5b599de73c6b5c37735fbad3aeca33d399))
- **deps:** lock file maintenance ([#53](https://github.com/bucketeer-io/javascript-client-sdk/issues/53)) ([41f9055](https://github.com/bucketeer-io/javascript-client-sdk/commit/41f90553bb61cb0cf1ac120d5aa3a1839dfb5ac0))
- **deps:** lock file maintenance ([#60](https://github.com/bucketeer-io/javascript-client-sdk/issues/60)) ([5b27cc4](https://github.com/bucketeer-io/javascript-client-sdk/commit/5b27cc474ad61dcc3174a41c8081894261d4602a))
- **deps:** pin dependencies ([#28](https://github.com/bucketeer-io/javascript-client-sdk/issues/28)) ([55a95c4](https://github.com/bucketeer-io/javascript-client-sdk/commit/55a95c4b0ea7c73016d224631d0622809af59545))
- **deps:** pin dependency cross-fetch to 3.1.5 ([#15](https://github.com/bucketeer-io/javascript-client-sdk/issues/15)) ([a8590e3](https://github.com/bucketeer-io/javascript-client-sdk/commit/a8590e351ae242081e9b8e9d45b386d25b1ad2c5))
- **deps:** update all non-major dependencies ([#12](https://github.com/bucketeer-io/javascript-client-sdk/issues/12)) ([092903b](https://github.com/bucketeer-io/javascript-client-sdk/commit/092903b1f9265a587e130d0f47f5dcb6467e5cf0))
- **deps:** update all non-major dependencies ([#16](https://github.com/bucketeer-io/javascript-client-sdk/issues/16)) ([5254854](https://github.com/bucketeer-io/javascript-client-sdk/commit/52548543913df5f3d62e9764dd53f0f8883a8e36))
- **deps:** update all non-major dependencies ([#18](https://github.com/bucketeer-io/javascript-client-sdk/issues/18)) ([a4fd27f](https://github.com/bucketeer-io/javascript-client-sdk/commit/a4fd27f8b282190c885464ff73299a89018c553b))
- **deps:** update all non-major dependencies ([#20](https://github.com/bucketeer-io/javascript-client-sdk/issues/20)) ([8d79e38](https://github.com/bucketeer-io/javascript-client-sdk/commit/8d79e387dc0544594e08ae196eabe049266c8e19))
- **deps:** update all non-major dependencies ([#23](https://github.com/bucketeer-io/javascript-client-sdk/issues/23)) ([06b5c65](https://github.com/bucketeer-io/javascript-client-sdk/commit/06b5c65c615018fce6ad3a6360acccc2a155795c))
- **deps:** update all non-major dependencies ([#25](https://github.com/bucketeer-io/javascript-client-sdk/issues/25)) ([84a0394](https://github.com/bucketeer-io/javascript-client-sdk/commit/84a039401697bb9da022f9a3f90ce7c0b4f5529e))
- **deps:** update all non-major dependencies ([#3](https://github.com/bucketeer-io/javascript-client-sdk/issues/3)) ([e617c9f](https://github.com/bucketeer-io/javascript-client-sdk/commit/e617c9f858548ab28b86bdf9e102ce3e5e985f2a))
- **deps:** update all non-major dependencies ([#30](https://github.com/bucketeer-io/javascript-client-sdk/issues/30)) ([2db73a6](https://github.com/bucketeer-io/javascript-client-sdk/commit/2db73a6309af45439ed75aedc9ff2d4afb35ac6e))
- **deps:** update all non-major dependencies ([#32](https://github.com/bucketeer-io/javascript-client-sdk/issues/32)) ([393b358](https://github.com/bucketeer-io/javascript-client-sdk/commit/393b358d78b47e5d0a5978dbd59a2cc58e18273d))
- **deps:** update all non-major dependencies ([#36](https://github.com/bucketeer-io/javascript-client-sdk/issues/36)) ([5f09018](https://github.com/bucketeer-io/javascript-client-sdk/commit/5f09018c4608ff71007f49cd87b7b799e08d1971))
- **deps:** update all non-major dependencies ([#37](https://github.com/bucketeer-io/javascript-client-sdk/issues/37)) ([3993e50](https://github.com/bucketeer-io/javascript-client-sdk/commit/3993e507132a495cfe9ca1fec9b41f7f36362d1f))
- **deps:** update all non-major dependencies ([#39](https://github.com/bucketeer-io/javascript-client-sdk/issues/39)) ([e006485](https://github.com/bucketeer-io/javascript-client-sdk/commit/e006485cbff1965d4728918dfa0e970571742f3b))
- **deps:** update all non-major dependencies ([#49](https://github.com/bucketeer-io/javascript-client-sdk/issues/49)) ([3542515](https://github.com/bucketeer-io/javascript-client-sdk/commit/3542515ee858babf2d7bebdb8c3e1cd6b06f3223))
- **deps:** update all non-major dependencies ([#52](https://github.com/bucketeer-io/javascript-client-sdk/issues/52)) ([79e6b6f](https://github.com/bucketeer-io/javascript-client-sdk/commit/79e6b6f474044d79f160ba91d5c2321a54c3224d))
- **deps:** update all non-major dependencies ([#55](https://github.com/bucketeer-io/javascript-client-sdk/issues/55)) ([bf66ab3](https://github.com/bucketeer-io/javascript-client-sdk/commit/bf66ab33c52f28690cce525760b2d7fc451d1e11))
- **deps:** update all non-major dependencies ([#59](https://github.com/bucketeer-io/javascript-client-sdk/issues/59)) ([db2dfae](https://github.com/bucketeer-io/javascript-client-sdk/commit/db2dfae27bdee3d100cdc40c629d5153ff59777e))
- **deps:** update all non-major dependencies ([#7](https://github.com/bucketeer-io/javascript-client-sdk/issues/7)) ([b46be11](https://github.com/bucketeer-io/javascript-client-sdk/commit/b46be114a58c4a1e28b4e6d74143e3865ae0df66))
- **deps:** update all non-major dependencies ([#9](https://github.com/bucketeer-io/javascript-client-sdk/issues/9)) ([f797e8f](https://github.com/bucketeer-io/javascript-client-sdk/commit/f797e8fecfbb4beecba401928879ca5ad1c82d9c))
- **deps:** update all non-major dependencies to v5.59.1 ([#61](https://github.com/bucketeer-io/javascript-client-sdk/issues/61)) ([c789cce](https://github.com/bucketeer-io/javascript-client-sdk/commit/c789cceb755808932c631566eb4b0a65ad4d720e))
- **deps:** update dependency @types/jsdom to v21 ([#11](https://github.com/bucketeer-io/javascript-client-sdk/issues/11)) ([53bf83f](https://github.com/bucketeer-io/javascript-client-sdk/commit/53bf83f85008a510b28cd2e4131e66e12cf1a860))
- **deps:** update dependency happy-dom to v9 ([#44](https://github.com/bucketeer-io/javascript-client-sdk/issues/44)) ([0e8d1bc](https://github.com/bucketeer-io/javascript-client-sdk/commit/0e8d1bc341b03ca401b66f7c5b7f2be869a4476c))
- **deps:** update dependency happy-dom to v9.8.2 ([#58](https://github.com/bucketeer-io/javascript-client-sdk/issues/58)) ([c296362](https://github.com/bucketeer-io/javascript-client-sdk/commit/c2963621541dd306e2ebb0b0be03f4b1b210d27f))
- **deps:** update dependency typescript to v5 ([#33](https://github.com/bucketeer-io/javascript-client-sdk/issues/33)) ([b21dbee](https://github.com/bucketeer-io/javascript-client-sdk/commit/b21dbee39a860194a5321f5457c83426ff0d1124))
- **deps:** update pnpm to v8 ([#40](https://github.com/bucketeer-io/javascript-client-sdk/issues/40)) ([4b59f33](https://github.com/bucketeer-io/javascript-client-sdk/commit/4b59f33424bf5cc04db0de79961141513915699d))
- introduce prettier ([#27](https://github.com/bucketeer-io/javascript-client-sdk/issues/27)) ([6fcbc0c](https://github.com/bucketeer-io/javascript-client-sdk/commit/6fcbc0ca0a772f585203f015d69c7ac500f7a8d7))

/// <reference path="../pb_data/types.d.ts" />
// M3s sync server (spec D28; plan docs/plans/2026-12-19-m3s-sync.md §3).
//
// One generic collection, `records`: the server never needs the app's
// schemas; validation stays in the app's Zod models. Each record belongs to
// one account (`owner`). The app derives a record's id from
// SHA-256(owner + tbl + key), so an upsert is an update by id, else a create.
//
// Last-write-wins is enforced by the update rule: an update is accepted only
// if its (updatedAt, deviceId) is newer than the stored one. Two versions
// stamped 0 (data from before sync) are a tie and the stored one stays. The
// app's compareStamps (src/storage/sync/clock.ts) uses the same order.
//
// Each record also names the version it was edited on (base*; empty for a
// new record or a first sync). A device that receives a version whose
// writer never saw the device's own one keeps its own one as a conflict.
//
// Records are never deleted through the API: a deletion is an update to a
// tombstone (`deleted`, data null), so every device learns about it.
//
// Also: sign-up off (the one account is created in the admin screen), auth
// tokens valid 30 days (plan Q5), no login alert e-mails (no mail server).

const OWNER = "@request.auth.id != '' && owner = @request.auth.id";

const NEWER =
  "(@request.body.updatedAt > updatedAt || " +
  "(@request.body.updatedAt = updatedAt && @request.body.updatedAt > 0 && @request.body.deviceId > deviceId))";

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    users.createRule = null;
    users.deleteRule = null;
    users.authToken.duration = 30 * 24 * 60 * 60;
    users.authAlert.enabled = false;
    app.save(users);

    const records = new Collection({
      type: "base",
      name: "records",
      listRule: OWNER,
      viewRule: OWNER,
      createRule: "@request.auth.id != '' && @request.body.owner = @request.auth.id",
      updateRule: [
        OWNER,
        "@request.body.owner:changed = false",
        "@request.body.tbl:changed = false",
        "@request.body.key:changed = false",
        NEWER,
      ].join(" && "),
      deleteRule: null,
      fields: [
        { name: "owner", type: "relation", required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: false },
        // The app's table: dayLogs, settings, exercises, workouts, routines (later more).
        { name: "tbl", type: "text", required: true, min: 1, max: 32, pattern: "^[A-Za-z]+$" },
        // The record's key in that table: a date or an id.
        { name: "key", type: "text", required: true, min: 1, max: 64, pattern: "^[A-Za-z0-9_-]+$" },
        // The record as the app stores it; null when deleted.
        { name: "data", type: "json", maxSize: 1048576 },
        // Hybrid clock of the write, ms; 0 for data from before sync.
        { name: "updatedAt", type: "number", onlyInt: true, min: 0 },
        { name: "deviceId", type: "text", required: true, min: 1, max: 64 },
        { name: "deleted", type: "bool" },
        // The version this one was edited on; baseDeviceId empty: none.
        { name: "baseUpdatedAt", type: "number", onlyInt: true, min: 0 },
        { name: "baseDeviceId", type: "text", max: 64 },
        { name: "created", type: "autodate", onCreate: true, onUpdate: false },
        // Server time of the last change: the app's pull cursor.
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
      ],
      indexes: [
        "CREATE UNIQUE INDEX `idx_records_owner_tbl_key` ON `records` (`owner`, `tbl`, `key`)",
        "CREATE INDEX `idx_records_owner_updated` ON `records` (`owner`, `updated`)",
      ],
    });
    app.save(records);
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId("records"));
    const users = app.findCollectionByNameOrId("users");
    users.createRule = "";
    users.deleteRule = "id = @request.auth.id";
    users.authToken.duration = 7 * 24 * 60 * 60;
    users.authAlert.enabled = true;
    app.save(users);
  },
);

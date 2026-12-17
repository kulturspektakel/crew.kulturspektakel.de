import {defineEndpoint} from '@directus/extensions-sdk';
import type {Accountability} from '@directus/types';

export default defineEndpoint({
  id: 'enum-values',
  handler: (router, {database, services, getSchema}) => {
    // GET /enum-values/:collection/:field -> ["value1", "value2", ...]
    router.get('/:collection/:field', async (req, res, next) => {
      try {
        const {collection, field} = req.params;

        // Only reveal enum values to users who can read the field.
        // readOne throws a ForbiddenError for unknown or unreadable fields.
        const fieldsService = new services.FieldsService({
          accountability: (req as {accountability?: Accountability}).accountability,
          schema: await getSchema(),
        });
        await fieldsService.readOne(collection, field);

        const {rows} = await database.raw<{rows: {value: string}[]}>(
          `
          SELECT e.enumlabel AS value
          FROM pg_attribute a
          JOIN pg_enum e ON e.enumtypid = a.atttypid
          -- Resolve the table through the search_path, like Directus does
          WHERE a.attrelid = to_regclass(quote_ident(?))
            AND a.attname = ?
          ORDER BY e.enumsortorder
          `,
          [collection, field],
        );

        res.json(rows.map((row) => row.value));
      } catch (error) {
        next(error);
      }
    });
  },
});

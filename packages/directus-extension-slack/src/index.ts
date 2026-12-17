import {defineHook} from '@directus/extensions-sdk';
import type {FilterHandler, User} from '@directus/types';

const AVATAR_FOLDER = '5ecf7a4d-821a-4e0b-aac8-380c1ef994fe';

type SlackAuthMeta = {
  identifier: string;
  provider: 'slack';
  providerPayload: {
    accessToken: string;
    userInfo: {
      ok: true;
      'user.name': string;
      'user.id': string;
      'user.email': string;
      'user.image_192'?: string;
      'team.id': string;
    };
  };
};

// Write payload: m2o fields like `avatar` take the related primary key
type UserPayload = Omit<Partial<User>, 'avatar'> & {avatar?: string | null};

export default defineHook(({filter}, {services, getSchema, logger}) => {
  async function syncAvatar(
    context: Parameters<FilterHandler>[2],
    currentAvatar: string | null,
    previousImageUrl: string | null,
    imageUrl: string | undefined,
    title: string,
  ): Promise<string | null> {
    // Slack image URLs change whenever the picture changes, so an unchanged URL
    // means the stored avatar is still current.
    if (!imageUrl || (currentAvatar && imageUrl === previousImageUrl)) {
      return currentAvatar;
    }

    try {
      const filesService = new services.FilesService({
        knex: context.database,
        schema: context.schema ?? (await getSchema({database: context.database})),
      });
      const newAvatar = String(
        await filesService.importOne(imageUrl, {title, folder: AVATAR_FOLDER}),
      );
      if (currentAvatar) {
        await filesService.deleteOne(currentAvatar).catch((e: unknown) => {
          logger.warn(e, `[slack] Failed to delete old avatar ${currentAvatar}`);
        });
      }
      return newAvatar;
    } catch (e) {
      // Never block a login because of the avatar
      logger.warn(e, '[slack] Failed to import avatar');
      return currentAvatar;
    }
  }

  const handler: FilterHandler<UserPayload> = async (payload, meta, context) => {
    const {identifier, providerPayload} = meta as SlackAuthMeta;
    const {userInfo, accessToken} = providerPayload;
    const {database} = context;

    const [user] = await database('directus_users')
      .select('avatar')
      .where('external_identifier', identifier);
    const [viewer] = await database('Viewer')
      .select('profilePicture')
      .where('id', userInfo['user.id']);

    const avatar = await syncAvatar(
      context,
      user?.avatar ?? null,
      viewer?.profilePicture ?? null,
      userInfo['user.image_192'],
      userInfo['user.name'],
    );

    await database('Viewer')
      .insert({
        id: userInfo['user.id'],
        email: userInfo['user.email'],
        displayName: userInfo['user.name'],
        profilePicture: userInfo['user.image_192'],
        slackToken: accessToken,
      })
      .onConflict('id')
      .merge();

    const [first_name = '', ...last_name] = userInfo['user.name'].split(' ');

    return {
      ...payload,
      first_name,
      last_name: last_name.join(' '),
      email: userInfo['user.email'],
      avatar,
    };
  };

  filter<UserPayload>('auth.create', handler);
  filter<UserPayload>('auth.update', handler);
});

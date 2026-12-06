import { SetMetadata } from '@nestjs/common';
import { ActionType } from '../permission.types';

export const ACTION_KEY = 'permissions:action';

/** Declares which action a handler performs on its form. */
export const Action = (action: ActionType) => SetMetadata(ACTION_KEY, action);

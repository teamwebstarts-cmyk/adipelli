import type { IHomeFeedRequest, IHomeFeedResponse } from '@adipeli/shared-types/src/home';
import { apiWithAuth } from './utils';

export class HomeService {
  constructor(private readonly mountPath: string = '/home') {}

  async getFeed(payload: IHomeFeedRequest): Promise<IHomeFeedResponse> {
    return (await apiWithAuth.post(`${this.mountPath}/feed`, payload)) as IHomeFeedResponse;
  }
}

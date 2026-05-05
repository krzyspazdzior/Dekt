import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { VideoItem } from '../models/room.model';

@Injectable({
  providedIn: 'root',
})
export class YoutubeService {
  private http = inject(HttpClient);
  private readonly API_KEY = import.meta.env['NG_APP_YT_API_KEY'];
  private readonly API_URL = 'https://www.googleapis.com/youtube/v3/videos';


  extractVideoId(url: string): string | null {
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
    const match = url.match(regex);
    return match ? match[1] : null;
  }

  fetchVideoDetails(videoId: string, addedBy: string): Observable<VideoItem> {
    const params = new HttpParams()
      .set('part', 'snippet,contentDetails,status')
      .set('id', videoId)
      .set('key', this.API_KEY);

    return this.http.get<any>(this.API_URL, { params }).pipe(
      map((response) => {
        const item = response.items?.[0];
        if (!item) {
          throw new Error('Video not found');
        }

        const { status, snippet, contentDetails } = item;

        if (!status.embeddable) {
          throw new Error('Video is not embeddable');
        }
        if (status.uploadStatus !== 'processed') {
          throw new Error('Video is still being processed');
        }
        if (!['public', 'unlisted'].includes(status.privacyStatus)) {
          throw new Error('Video must be public or unlisted');
        }

        return {
          videoId: item.id,
          title: snippet.title,
          thumbnail: snippet.thumbnails?.high?.url || snippet.thumbnails?.default?.url,
          duration: this.parseISO8601Duration(contentDetails.duration),
          addedBy: addedBy,
        };
      })
    );
  }

  private parseISO8601Duration(duration: string): number {
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return 0;

    const hours = parseInt(match[1] || '0', 10);
    const minutes = parseInt(match[2] || '0', 10);
    const seconds = parseInt(match[3] || '0', 10);

    return hours * 3600 + minutes * 60 + seconds;
  }
}

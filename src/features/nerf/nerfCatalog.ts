export interface NerfCatalogSite {
  title: string;
  latitude: number;
  longitude: number;
  url?: string;
  video?: string;
  playback?: "flat" | "360";
  foreground?: boolean;
  thumbnail?: string;
  relatedIds: readonly string[];
}

/** Snapshot of the collected NeRF sites. Media URLs can be refreshed from the catalog. */
export const nerfCatalog: readonly NerfCatalogSite[] = [
  {
    "title": "US Supreme Court, Washington, DC",
    "foreground": true,
    "playback": "360",
    "latitude": 38.8906,
    "longitude": -77.0044,
    "url": "https://www.mapillary.com/app/?lat=21.17120472949243&lng=-23.71105989758007&z=2.41171875&nerf=washington-dc-supreme-court-1",
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPoXAlB237aa9RiHEfSITtbCGQ0j9OECEEwit1CAnvfR53lKZ4NMr0CWXbZ0WTQyydTwMTuowRkoyz1Gtf8tUrD13jGBz6Wbk1ntaSuI2hUiILeg47rbi2H9_7yTu3VkpETKX5gnTqCPTVPJeCypXajF0a3bP3rfau24P09.mp4/washington-dc-supreme-court-360.mp4?_nc_gid=SKRoV4dHnZBOn6a9EoE4RQ&_nc_oc=AdptmLAr8SogXfEifEsPrrCj9WJzU4xz95XKNyEFc4PIPEezjQglvCnLn5p2Hmtt_gQ&ccb=10-5&oh=00_AQVGEV-aw--MCs06y8xJVEncoqbF6EXYl_i3g8kQ4LrDpA&oe=6B3F187E&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPNtZFn4s7-_7OyVklnf0EQFWqrFU8RkH5wuAsA0ETDUSoCNJmVi511vlA2ypTKkZUC63WVqeDnJXGruoHq2IaGKCzCLq9yzZ0L7PvfwtfVfovPrDCnBzspypoKulZRBhMSuFQORxb1BvuzYp8O3rjzQIjWQlICuMqhlCwDIQ0.jpg/washington-dc-supreme-court-thumb.jpg?_nc_gid=SKRoV4dHnZBOn6a9EoE4RQ&_nc_oc=AdqlhdZdPbao-vwxO_6Tx7hi3h90qExkrsg_lrwDkGfikASSVBemi-ckz0y2_qA6FeM&ccb=10-5&oh=00_AQVjwj62zAcmUdElb0n5iUO_b9bPiS-n7oEZ85Q-K00fGg&oe=6B3EFB20&_nc_sid=4ea22a",
    "relatedIds": [
      "269535228311517",
      "484531439468002",
      "407402547535866"
    ]
  },
  {
    "title": "Lumen Field, Seattle, WA",
    "playback": "flat",
    "latitude": 47.596597684389,
    "longitude": -122.33316203868,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQMuM-ZbqrpQu3HInj_jbArcjwsfYOI86VTU4AOQn8ssllF22iNDdqIDY3mF-rvYdkUmTDdi82UrVobvqcf2e002ONHJHYDdpchojHxGPLdYxcmeI0oz03GzN6lUTqgLITgR5xrfeoEEJvoi0mZRqfRQ8vw.mp4/seattle-lumen-field-1.mp4?_nc_gid=gacpCYFWlus8pgqBye5eWg&_nc_oc=AdqLlWDSGOEuONvOQwQoGS9AnqXLJfBkkxtukrdVFgCEVyhVGFFC9ljPhAhBoyaXb9o&ccb=10-5&oh=00_AQUfq-awzF2_9Mw-7VAOny0kv-QCtdkBBPLkJHjlDZ0ivg&oe=6B406AEA&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQMGIwOvXBjNbZkJ2EsenSR8Ipi6FYwLX2WP_9mJUzqTxvaotrHqJsswRafT0Khg32TLXYxnONbOwpFjXfICr75T4RmDt7ztT1MSiuaqVcpdhuLuJpLYM7ggz_5Duf9hwuE2POr6G2-ptyMbkecaKxkUHM1iPacu.jpg/seattle-lumen-field-thumb.jpg?_nc_gid=gacpCYFWlus8pgqBye5eWg&_nc_oc=Adooq6dwC6WLbi14oe49sMp-tTz7XbSjzXx9WF0EH962dMiml0a_hwabzIuXGd7p29g&ccb=10-5&oh=00_AQXogjQ3SN1nFsWxn9RHb5_YBfNNERCkdTpxvJi2CuYRcQ&oe=6B407A2F&_nc_sid=4ea22a",
    "relatedIds": [
      "761237698475636",
      "2263479150489702",
      "1431676544005688"
    ]
  },
  {
    "title": "Thomas Jefferson Memorial, Washington, DC",
    "playback": "flat",
    "latitude": 38.8814,
    "longitude": -77.0365,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQOxrb7QeWZQcM_ijdwv8i1sore5m2BdwpNzeCojh5I556mTrOpP6VOFiz-snwVvjiQSHFWuVJs6yLlYqOZDhJhoQBfz8iZlYvaOcCoCK1McllVFLE8etsiyHAW_O4Tl50NT14-ZcAplF4ffQmJgmdSUNIJD9ziMc4tti38q.mp4/washington-jefferson-memorial-1.mp4?_nc_gid=gacpCYFWlus8pgqBye5eWg&_nc_oc=Adq69LPDkDu6L2eDxOSkKFOD5Der0Pw5edo5D_3ZK60WhSVtK1aUVZ9ONq3od1kHOJE&ccb=10-5&oh=00_AQXdu5YqnRL43tVoH0sx3snAyDqpe3sigJrvUnyWk3QhAg&oe=6B404C69&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQNbZEkxSvitqYq9n6LisLHa3YWTiTyXV5SZ-7Yt3rEWYB50TJoHPgtkBoyqGB3sktHIqIP8oc8T4F_giX8McFVIwqF9ontyXC3Yiu18VVr4b1C3-ZiF6PW4SMXEuag127cda8w1aV4Q7M4_CwbTZECwevSj-koC1QKLNgOrYpcnRQ.jpg/washington-jefferson-memorial-thumb.jpg?_nc_gid=gacpCYFWlus8pgqBye5eWg&_nc_oc=Adp5L2VNbHR9wyto03O1bEqd4GhBz3Y_xDLoQRZqVjJjzhe9Y3gKIlYkcd3EF2ASKZo&ccb=10-5&oh=00_AQUiaF2nO49sYmOghHWtokp0bR04TrsD-L4aiThyyXfANw&oe=6B4077CE&_nc_sid=4ea22a",
    "relatedIds": [
      "1040792546489316",
      "387887943287842",
      "1300062643768342"
    ]
  },
  {
    "title": "Painted Ladies, San Francisco, CA, USA",
    "latitude": 37.7763,
    "longitude": -122.4328,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPykvs1xyurIBey4PWJLgIWspi5Y7hQW7qMIy8PqL9VJTxrnMtFfv-d0SRtNUxvYs5qimZROzMkaXlYYSQjjpCgFuASBuRriY2joMBIuy8bnEJoMEO8usNLlOPeQZXH3Q1DrF9WEvH4xXtYsyVjo3LbE24wjEwrQ-KrkztDgw.mp4/san-francisco-painted-ladies-360.mp4?_nc_gid=I9P1BdaV0j01EQhv4dA6Lg&_nc_oc=AdrgGv1HuKo1oVaWhaotit4SDD0FdKT95nakRGwdBto1FMy1EPVcZ8obC5KBoF85icQ&ccb=10-5&oh=00_AQXKrfvoZsBrQTCskLkNtH6qhNu26O6m4V8c5SqMiWXAVQ&oe=6B406549&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQNZ640xonhUll9kb9wZf_ksloSwz4Fx1ds8ZlSWDAsmX0cTbfHv6LpNIB1sZDJ8tnC_unLAN0hVCIuf9XEkfxuiHy6TBWw-pkFbS7reK2T8incbZC4TBB7xEg7e-oau7wgZEmCI1OkYW_q7hsEgJTFMmOurtyqlyrUuSekuRBg_.jpg/san-francisco-painted-ladies-thumb.jpg?_nc_gid=I9P1BdaV0j01EQhv4dA6Lg&_nc_oc=AdpE25esqZx5MOktBFD6OfRKfxX8XaYrY7q4bhqjvb2ve6WUYOF7VxHUZ1cJxywPMN0&ccb=10-5&oh=00_AQXmFh5tlkYrqeRmpPVJRb8N78IvRYFMD47Y1v14V1BliQ&oe=6B407A8E&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "456981262995916",
      "1730054714042270",
      "151760160833604"
    ]
  },
  {
    "title": "Union Square, San Francisco, USA",
    "latitude": 37.7879,
    "longitude": -122.4075,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQOmWD_aG0_fiwBpLbug1puV4zH2GJK6wI_N9YsCakZpD4y7MaUU1CPbQWj7sHd2MIYR_ZA1UqzOjcabTxArWmDM4Fok8kTei8To_K_0Bj0e5gpk8bQi8mKgAiMkGWzyarb4ktq1oVyzby65N_JxG50dEyuJNQYHrpDdZzoQ.mp4/san-francisico-union-square-360.mp4?_nc_gid=I9P1BdaV0j01EQhv4dA6Lg&_nc_oc=Adq5xnxdbgyYHxOcb-NL5v4L4u7HonVleDEKy8jF98oY7ZfqxIC_Ij0dqvnqZOo9LgY&ccb=10-5&oh=00_AQWfzywvP097KhPuqYd5Yk0YqvejRyzsw6wM6yacASys0Q&oe=6B407891&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQM2YSMS9T0jdtOggcht7ggwaEulAIGDTWyukG6xxlnrx7Kjsd09pQ15w1INC0FzaAXo2kbyxrqoEkgi3hBLA_lHsr9yuH8VUIixWitsw4L5MA3NrM75ngxydWBhFqHHkRZoxuPmgZBkyt_VxKw2F_jmSb0J_bh0tAobcZ0Y27o.jpg/san-francisico-union-square-thumb.jpg?_nc_gid=I9P1BdaV0j01EQhv4dA6Lg&_nc_oc=AdoHdtWlujQa_mDqQCAyLgUpdEPN_PMD4KEQeBzHHGzqsfxwNpq3ymQS5JEb2IGx3iQ&ccb=10-5&oh=00_AQXEgkswvPQDT2UNDHuzjCxfZayny-LLKSWnln_6ma-lUA&oe=6B4088AB&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "845080119799616",
      "311416284418778"
    ]
  },
  {
    "title": "The Huntington Japanese Garden, Los Angeles, CA, USA",
    "latitude": 34.1275,
    "longitude": -118.116,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQMR-i9q1BTSJKghxVe7GrMZ6GMxPt8lcrF_SrGzijpWtEM7gACY_gdPpbh1My5VXelvZJxR0ZzYReognGlMMd-4sSv0M0zEqMM1FvU4lHnX5W6Ctp3S4Ov3Z4k_rqhOf1TKU_PB8tgFGH92RxLR6c5yOln5l5dY8IwcB5GacQ6n21KzAYGq9rlqSA.mp4/los-angeles-the-huntington-japanese-garden-1.mp4?_nc_gid=I9P1BdaV0j01EQhv4dA6Lg&_nc_oc=Adql2IZ28fVCn0k84CvJGpftjBEgpDMyTAh4uI5i1f0HbQQqUKtYQrmUyBPv8lCsF_w&ccb=10-5&oh=00_AQVbxq34Xcb5GSW1aVY_wwBRK0DaKI83vzd1ZacoZwYP5A&oe=6B4069FB&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQMiVNML_-75rbAF6TvFn3cCrt2ZXo1vPORkOvXmKPWZK-2PRTCaqEUWX-Bwq0lSk5rYQa35b-UwmulmdDYsPR-zt5uA4PwAaCXsEXDmDOsPGPcHjznxmT391B0b6yAarXjf2cn6VKtL8BBKAwKMK8TFND6ag2y_9WsLHZJbEJxZAsOSQg5e0rBOQZcuAIk.jpg/los-angeles-the-huntington-japanese-garden-thumb.jpg?_nc_gid=I9P1BdaV0j01EQhv4dA6Lg&_nc_oc=AdrPpvPhO3qW-1l-wUlxApUYXpBP2ZheBO-F2LQtO2DqLMx-5uSD9QU92jqmF56G8DI&ccb=10-5&oh=00_AQWWYpXDvk4OFmVo-uRjjQIRjA-a0BWdbO1wLER_-ijB2w&oe=6B406F4E&_nc_sid=4ea22a",
    "playback": "flat",
    "relatedIds": [
      "371866095758513",
      "748976230659757",
      "292630070349070"
    ]
  },
  {
    "title": "El Castillo, Chichén Itzá, Mexico",
    "latitude": 20.6829,
    "longitude": -88.5686,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQMqJCQeumWk3GUvYgBTV1vP4CRGLaQ7jlE2U3C5h5eqmGuukmCD8ygkT-D8QcJxKLbzftFwia6pkDG_6pcL2dgz4sprA-vTi6QZLY9ZgDpyrFBs86LzYzYrPXzMtqPmq8eC5KXqAeYlIn_Sh4yot7AeH_N0fp3Vkw.mp4/chichen-itza-el-castillo-1.mp4?_nc_gid=I9P1BdaV0j01EQhv4dA6Lg&_nc_oc=Ado7oa1tFnnbrNxWROLYTPHhxNMkfkQAQ9aMdz8J6k4VVej4-Rsdx996MF5prcCJVY0&ccb=10-5&oh=00_AQViKgR3QwPevGI93JY-dvg9hxqBbCeoTJN7dV-mJoSDlw&oe=6B4091EC&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQMnYpRWfUgd6O9lEi1SThkCQ66mwXZ1oZXtK2FEFT_KVR0uKVUxrMA_VKjHAyw9kxKM1JsFR9Vyw3Ze2NVGA8VoxMeLHit1g9KxCg4nHBcHTUhn_xXALhpBR-pcez_ljNjkFSm2LobDHIA7anUhO9fg6MRTpnRGmpOpijo.jpg/chichen-itza-el-castillo-thumb.jpg?_nc_gid=I9P1BdaV0j01EQhv4dA6Lg&_nc_oc=AdowYtysF2HWovrRJEi5KafLekXe9P3WY2a1E-jFYegEr62lTXNm69nIrZwVmTe9xpk&ccb=10-5&oh=00_AQWkfbYKIFRIzcKF2TILd5S6OQcXKOAQHZfmvuqmyFA29A&oe=6B406F68&_nc_sid=4ea22a",
    "playback": "flat",
    "relatedIds": [
      "3645893715676516",
      "321758950912276",
      "379381328353779"
    ]
  },
  {
    "title": "Templo de San Servacio, Valladolid, Mexico",
    "latitude": 20.689,
    "longitude": -88.2013,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQMUphVFUYIhWfA-jX5ZnnLhzUuCTF3eRzZk35KEfpLCUDIvvShEJ4sAK1ghdWjjO1kq2abAbdY2iK4A81NGK5EigFW4ytpotoJf6sq4IAgVfaPZ31W6Y32Sb8aSfu_A1AREmotkg5V_sppjEMxI5MM-a-8do3vY445y5hecwEP4MLgn.mp4/valladolid-templo-de-san-servacio-360.mp4?_nc_gid=I9P1BdaV0j01EQhv4dA6Lg&_nc_oc=Adry4X_ya7gCeAxmihQHldAw4m2yFhHSdfMnv3SzeB7R5YSghqIodTY5LDPVEtLRl-Q&ccb=10-5&oh=00_AQXFpU4TYf5H_Rd5sPzIA6q0u_oiliO_iyWrLxgirxtZ0g&oe=6B4095E2&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPVLfoM9mwA1OI5GOj80YiR1ZCKgv6Xq5N0yKtF77hYy46jK5ECXjweukjDTdFjQed2BTIacu6Kf0rorm3T5UWxnMUdlNV0Gd8mvaPJKGKGuZdLriTDNQ8bAxoucdaqRyFZoP5C2Y6I2epkEMN0IEaH1F-3h__UsMkZBRzNO7RiWHrZEII.jpg/valladolid-templo-de-san-servacio-thumb.jpg?_nc_gid=I9P1BdaV0j01EQhv4dA6Lg&_nc_oc=Adr0SviXEGCyTcahsKR5fIymk6hxXezozHkT2xZZeaoqOo6qPtW43mMVwqorojfnbDo&ccb=10-5&oh=00_AQVOy9qEV9vkaJBINxhlXqh0RalXQodCSzi1OjwrsxIWRw&oe=6B408C68&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "1084719629484007",
      "2406524189558070",
      "308804388576821"
    ]
  },
  {
    "title": "Central Park Bethesda Terrace, New York, NY, USA",
    "latitude": 40.7738,
    "longitude": -73.9709,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQOgc-EMDS4G4s79kDrGNfZH9GehIro6hZUmxHQDCEN-LtHuxf4z48b9OuRT6dC6GS-pysgNTsL_ig9OUtWRC7-MceUlPk_LSweIx11xCBYbOODo5uQYVbkMtcZPVZYfi-3kcA5iTdpd2uxAdzSJuPe_.mp4/new-york-bethesda-1.mp4?_nc_gid=I9P1BdaV0j01EQhv4dA6Lg&_nc_oc=Adqb-zKr4x6601to1kanRaO-mnwUtE-GSWgnDMbNbzjA1cwATbd_qxnpn_xd_H3hV0g&ccb=10-5&oh=00_AQU5Drobmgm-so8ghgFQpu3WddewBGo3dNa19RlY4yuXzQ&oe=6B4076A3&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPH7wrR1P2rzJ76KO2j0vu6glHrKvt_W5-7oFSN9-A77Tl25gO3EHxDnvP_rtpzH86S-1yeD0GUXO8LtRu8FqRvH0LMsnVcNufzeZqlZry6fnctqbTmFtzKH_LKVWM8BJOnOVufRvL7AvEQQu7ytFvry2pcuQ.jpg/new-york-bethesda-thumb.jpg?_nc_gid=I9P1BdaV0j01EQhv4dA6Lg&_nc_oc=AdrAl_8FpqpuYyKsU7CgU1GfbdPzoPLzQC3CFsIeJKAGJqtf2O6mUqucXKghd6Kda98&ccb=10-5&oh=00_AQXNGr6qV92x-6av3K0f3jVu-Dre-J2NRth22wB6FWkn7g&oe=6B406CF3&_nc_sid=4ea22a",
    "playback": "flat",
    "relatedIds": [
      "1673199453040907",
      "1150384129131399",
      "1668988920151196"
    ]
  },
  {
    "title": "Great Dome at MIT, Cambridge, MA, USA",
    "latitude": 42.3598,
    "longitude": -71.0921,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQNxXUQr89tWt3QKevAbCOJub8oeTpWCKcoXB4zkobl4mn9pI-VzaFvbmhMe3_vV20jv_a4BUzMs38k8A0Viy3uHrVqoDLnr4coptM_H4DZQsxxE6qePkl77GMY9xMrn8FzjWgBR8dnjdci-3OPRDJf4.mp4/boston-mit-dome-360.mp4?_nc_gid=I9P1BdaV0j01EQhv4dA6Lg&_nc_oc=AdpxfBzqIV02thBRYn77Ap5vQsjpRVFORE7wtzcjIE1quXhIILEKQh4SRCMoE_PJoEQ&ccb=10-5&oh=00_AQWd8_f_UlCYZdDs4GW7ELTShKOaBCpC01fnbWw0ROPF-A&oe=6B407DA3&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPMyQwbLTUbspnsQm_y02ERyNJZ7SxkR-dSSwY5jgiiX_lBDJJ1lm6mwqHD2Oqr9sYVzqCWMTmDhEkA563mBrs3zYfsJFPaf-rma5JQM9JlpOU_7HLg20DJvj4-CcJLJKGh61AQ_JJ_xcKJBNnA-u1CykY.jpg/boston-mit-dome-thumb.jpg?_nc_gid=I9P1BdaV0j01EQhv4dA6Lg&_nc_oc=AdrVgwyviJYzMYuJNnWuAO8IFas7UwNQf5pmJui1QDozK_ZeLPmFgoq1jmgfQOZHz2M&ccb=10-5&oh=00_AQU6aqUeWN420ABAWBg9wZpDaxph7B2Ep7YJqOcoQy6_Qw&oe=6B407983&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "337839855904166",
      "1086078066037077"
    ]
  },
  {
    "title": "Place Gennevilliers-Laliberté, Montreal, Canada",
    "latitude": 45.554,
    "longitude": -73.54,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPePvopRutOHl1prOBxXs1UJm-ycjlC7-7-_dTi9ZnZkLv3MoLfW6ZG6MGKFLm0g9lsMj9aHC22uF7QrLHcH5D0PtSUeJ0HEX1aFTj2-tGRnJTW2p-zYDX_uRGf9kPUesxuPcYV3ytYhieypWoWzmkeFFnEi7NlevbLtQqpajQvbOwN1AiwwA.mp4/montreal-place-gennevilliers-lalibert-360.mp4?_nc_gid=vmipApCRKR-s31cQWgb5kw&_nc_oc=AdpVPZy9zdH7BrTSgKAD8C7YElCGcQQQJWY0m02U5kOQF2xxJGyCVJ6lDpFhZN-6GV8&ccb=10-5&oh=00_AQVlT6Erx1QH_qz05Au0NxcgdIA2ZyqQrMovgqKAFvtOVA&oe=6B409F75&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQOeT7-8i_29qYQpXMVB0frFsOk30Hx-8s01j_I_7YICfmlkGpBAoOYU1sdCRFVTWLf662vpsBhfu26xjPxrQJQQhGbgBPnRZ0ACXSv7MjOvtpDGtafa_lNL-eFyeLOg0pUGS1cK2OJOmaBRc-TQlxJUk0iCSYARMg3Fxaku1u4VRcuOT61__sNJ.jpg/montreal-place-gennevilliers-lalibert-thumb.jpg?_nc_gid=vmipApCRKR-s31cQWgb5kw&_nc_oc=AdqO97IsWKuF19nx8NuuiGzvs0jOpVDH-EXKQ73kGr9bmOiyiuVOxfWDtYSYeruxMyc&ccb=10-5&oh=00_AQWhugGbfSI5NXhIh3n8UhikLwejJkpwblCjASZHY0mvFA&oe=6B40B126&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "954490056197583",
      "1818499655283744"
    ]
  },
  {
    "title": "Wellington Arch, London, United Kingdom",
    "latitude": 51.5025,
    "longitude": -0.1505,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQP2eYsZweaMWv3me2IHtYoN5Uu4D_HsK6BD-2_prmXyb0X5Qu9d19SuGATxKf-kVby7UgZnrhSdsOisD_uGlaYsdfd4GVsxsrMP98PH9GU6ciR9-r8gwWLfT3Q90DYzz7GldXfom6qPpYilAu4KU5fwqO-9PAMBZQ.mp4/london-wellington-arch-360.mp4?_nc_gid=vmipApCRKR-s31cQWgb5kw&_nc_oc=AdrWFWsVFJiadR84pnczHABpaPJ6gzvLD7Ni2X851ZGA4zN0Zkm_ZaLDU23h1lRCRpE&ccb=10-5&oh=00_AQUrBzuk93eyPDyjB_WfmG--WleIon2akTHXt6IAET5rmQ&oe=6B40AF23&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQO7v7_nqA-JvPNx72anT09iv3v0aceG0DBdeY940AcIJkgtNOl_NTWzC71YBOC2WWv2Av99cLtj2VmIy9FI4OLEMhepyNvOLtHXLAaVLcHTufWiovr5sNGz_l3yUbe22U5en6xDXCnuVqYMKg-mUQttDdfko1NyrTua.jpg/london-wellington-arch-thumb.jpg?_nc_gid=vmipApCRKR-s31cQWgb5kw&_nc_oc=Adrwq_SHv01Rzj_iQJMvMKNOw1E_wat4iDlpwtirqdfmXTdnioa_d-yqpC--ElHDB-c&ccb=10-5&oh=00_AQWZhmPu4C9J4SbpY5pkoyIxzP_FnkYP_r7zB_Nsw_jEog&oe=6B408AE3&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "1091333762096914",
      "750080603895534",
      "1589504411808693"
    ]
  },
  {
    "title": "Eiffel Tower Park, Paris, France",
    "latitude": 48.8575,
    "longitude": 2.2953,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPWMeaFcfI3V6LtWJ85Cfzpdj5bXkZFY1CI_or7P6TkzhOn2fRqs2Z5dX47Jbf3l5YLWysKW7-qBB9Rq8MF-z4VgPOKkHCQ_GCjYTHZHO5Jyx_1nrwug1rvjJQm78bwEOhxrsjAm6hwCv8Lzrzn9J64E8u0Vnk1Qqo.mp4/paris-eiffel-tower-park-360.mp4?_nc_gid=vmipApCRKR-s31cQWgb5kw&_nc_oc=AdqAAHi1v76GkS477xAN_R_kFziOxFa5VD11_TmsmPJvYvm3PaQNiWVBPH3jLhEOxdQ&ccb=10-5&oh=00_AQV-fdjL9MPVxd_jJBr-kA6ALjqmPO1iqgVffEd0lDmz2A&oe=6B408CE5&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPkq_y67-5GB4_PRr1Hg6ayweqRBwKhZuF2rST0EEe6rez-un2vryg62oZbNPuSuDoXV4iqdO7Wn9SIrjoETcJUfdMdmLeSMDJT4szNE_Zg7SH0JR3va2GVOvfqkxqdkLNPgQI1AwntFCd4ltLpW24Gf-3tfd0iTih5aQ.jpg/paris-eiffel-tower-park-thumb.jpg?_nc_gid=vmipApCRKR-s31cQWgb5kw&_nc_oc=AdoZ7Rd3v6UtCRlYck6-yqobB_V3e2Mfydch8FNi06Xwl1jV_uXEF3WU3O-41jEI3A0&ccb=10-5&oh=00_AQUV79LLA6wX9UXj7HiaAxxvW9w-Re40DQloyP3Vl0q1BQ&oe=6B409966&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "1395451477753103",
      "760767052593679",
      "1794532977734416"
    ]
  },
  {
    "title": "Parrocchia Sant’Abbondio, Ranzo, Switzerland",
    "latitude": 46.1208,
    "longitude": 8.798,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQMskZq3YQyzWrAfLijdclq2Us7jDyTAPvkWI9_X4DXQWVNTNhXGF_26XKu4Nv0y0GCiaHRLpBLlUuVG2A-MzzlVTHSlE8hSXxFAbjPVyw_xr9fndoyQqf52cEY-hOPx5hqfTI_I7O0F0BJO2nl_R9ze6KeN4mlWO85PlTKgd6qg.mp4/ranzo-parrocchia-sant-abbondio-360.mp4?_nc_gid=vmipApCRKR-s31cQWgb5kw&_nc_oc=Adph_HEfR71egFGm2Di8_Ypz9iKigJEBt9Yc5toksy0bqvPj_FIOf9gCFt-igtQ5dno&ccb=10-5&oh=00_AQWeFAG3LS23BPLso1NEZYpRjOE6P_3LfX_XXT9UqvG3rw&oe=6B40A19C&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQP-qWtJFdOece-BWsl4y8f1SUA3wl8okHsbst0QXY-TUpYCm6kwY9uEwngKrSs4FA6NJDpHYzHwK9ZklOD7MawPv8lOk6VMpLIDQLl1fvr230MWJGCpgyaHARAx-O72OsAbkJe7YQ1gMPrFHrNyu6-AwbRWbJ4gbNKK4lsHTyU0WTU.jpg/ranzo-parrocchia-sant-abbondio-thumb.jpg?_nc_gid=vmipApCRKR-s31cQWgb5kw&_nc_oc=Adp_flW-R1w7PSQkWQtDKf9mbXxQfOd3RrWIE0GIMmWN-bVMzSPUKq1svBKnAOOxJtc&ccb=10-5&oh=00_AQWwMFScT7URyY-qF0ditrbfJDgdORrLaB_BXI7tAWwRqA&oe=6B408904&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "589289613567395",
      "3085919591555737",
      "455188584265768"
    ]
  },
  {
    "title": "Bullinger Platz, Zurich, Switzerland",
    "latitude": 47.3785,
    "longitude": 8.5134,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPpp7GKc94D_lalAGZg4Z_A5nUpMax92reUHhZItdB_xi_Ipomp0OmTAQ2jrmfEpyXc9BVrIFI_JaKO6BN9MD8r_2xUoqiPWjrdwxeXAV3QtgbNdkd0uDcfgti4ktXYKzbGUllhLC5SEjvaJ-zgtQisW_QeianjMA.mp4/zurich-bullinger-platz-360.mp4?_nc_gid=vmipApCRKR-s31cQWgb5kw&_nc_oc=AdqaSS-ZZIQG6Wl1Dlwcsydt56UVZNChKJUaC1GDf1gUd7rBGCG5mjf6SmeIwUqCbDQ&ccb=10-5&oh=00_AQVNoItP25zcjiRwa3EUp8FwptK72AQ73RB9w1Qpyk3GFA&oe=6B408949&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQM9IQ5m3L7PGqirlGIs0ngCputFL0kzAjomcVX-RgvBGxDpTnnfKbOGbNl6dBn3qnGX-z37sr_5jO2eMfSeJ5lGXD_BVbGjReYcavPYx3zrwBnhgXWUeMrZvbTAiuCOdZ2cCO1llI4cfu5Bcs54gfWWz486DJ9a0SuF.jpg/zurich-bullinger-platz-thumb.jpg?_nc_gid=vmipApCRKR-s31cQWgb5kw&_nc_oc=AdoBOWV8LGezB8UDklq6ecFP-GwVNuuKoo9a7M9TDWaF-E2XPPOcgUGlLLCDArzjKrs&ccb=10-5&oh=00_AQWIc9UvK9vxuJmINHjoQQzJB5loDelmfJ1boU-obljv0A&oe=6B40A511&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "791517499491210",
      "1090192998898347",
      "1077054093374912"
    ]
  },
  {
    "title": "Arc de Triomphe, Paris, France",
    "latitude": 48.8738,
    "longitude": 2.295,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQN_LRs7zYXS36Di5_JVCxLhN2B_bFsiERsf_WlaxdUj4vTaFMcx5WxLr9_cdYjv_9RON1GFMFJNjy79PX8EBkQPnBfQwEnK7sRmEcmwYBxxorxUuN7rLyZ6ywmj8dTVzba5H6wImxo1A04GpNJBhhVe5nB_mloa.mp4/paris-arc-de-triomphe-360.mp4?_nc_gid=DGal66bqdMaMFhcu4zvdYw&_nc_oc=AdrLd7PPtGYSsyho_Ijxrcibx7L91W77e2tKpyIUP9k_UKgUh5Suv53Xsz6910Fii7Y&ccb=10-5&oh=00_AQVL-veOwi0oexUNpq5Q00OqVmjhCvEcjwgEtOhYfpzF1w&oe=6B40AA62&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQNxnlFL4qYDP2GV_GMO0XLEKm6a5DNC7Y9yDQuIVb0DFUWTuW1bQCUZbb7q-eh_VJdxFTiiiOCI3AfvMExB-zQKJNeOV19e8632HIWzz7FRJ1kZ4rIKD1sHCVbIOzuwiPnszMHK-qCOFcbgVWXCX82zDmZdilav-uU.jpg/paris-arc-de-triomphe-thumb.jpg?_nc_gid=DGal66bqdMaMFhcu4zvdYw&_nc_oc=AdqExjUjDXKimia87qLMie-7Pay8E7rEw-5tOZfw3z1iXTfjr1biJGOL_ZGv0zKrtD0&ccb=10-5&oh=00_AQXg8nlFBvOTvxLP4kg4FQ17md3MJX3Hl044WCx_x7NZmA&oe=6B40B038&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "1367284974153833",
      "907000824201856",
      "1560663948024787"
    ]
  },
  {
    "title": "Swiss National Museum, Zurich, Switzerland",
    "latitude": 47.3791,
    "longitude": 8.5406,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPt81S3yfeZZ2iGeW-kLIScvLedU8xcWbDu73XWIfNLe9Hjhyta9cuuI4OTbnXx5taoywjqdlLTpkCCnQsIE5WAmeGGCOg7GCYneeBuY4J-rlGU0L2P1CzXFFhVIGLPsF818nJp5s_smWFnkutnwJlCzx1Yk8DT-2zpqgeojg.mp4/zurich-swiss-national-museum-360.mp4?_nc_gid=DGal66bqdMaMFhcu4zvdYw&_nc_oc=AdqTW6VfKYKkjPLVF87LIh8aVk-tlLwdUKmEkZATK2YbPu9hXLQIV1clN4uoUBvFrf8&ccb=10-5&oh=00_AQVG1c8_Fmbw4vaTIaQvxWJjB5t7IQm_xkYuyw3LnsgqUQ&oe=6B40914B&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPORlhAfdadrRIB60VnCD4QtZZ7DIk0oJM9EP8Nnmd2eMPJg_Rfi5KqUFJB-eVtlwUIBpTpvtliNIZfe3frIHgKcfI_ei_cqZLs9bVPN6CYCVFaG4q2dAYQOGiJmq5WFfHZlw18_oxkanUzuETowyZd9JtW_qShR7Nl0O6d8e7p.jpg/zurich-swiss-national-museum-thumb.jpg?_nc_gid=DGal66bqdMaMFhcu4zvdYw&_nc_oc=Adp2j4kbFWZYV9ZMvPUBPuRpQNC09eN73JfF_WwXj_f2-F3W89kJIkXucui9r43qEyM&ccb=10-5&oh=00_AQUSJ6UogiQ2jL1yYq2EIyCiCiUpbvm8sRePx7Bis0gYNQ&oe=6B409082&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "401176262480270",
      "919638313061244",
      "885047723096215"
    ]
  },
  {
    "title": "Polyterasse ETH Zurich, Switzerland",
    "latitude": 47.3765,
    "longitude": 8.5479,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQMt5l1UMJcnw0dVJu5p5VcVRzSiH6HD_XHKvBhUisQvlyea0hmHYHYf2hTdSVp6UbJnnb_8Up5ue415x7HMnTAayGBTGwvXWWa7uU9iTq18p0mUx3lx_NqVXBwwCNgGEhGI1WqolOYe36-sQ_Hqj8fNtJu4zAHfhsM.mp4/zurich-polyterasse-ethz-360.mp4?_nc_gid=DGal66bqdMaMFhcu4zvdYw&_nc_oc=AdqmvXWuu-9tuDTFVbIp9sVQa5ub67DzZXSJqrC0fwuBd6UiSnFQsj-Ez8Iq0EciTHU&ccb=10-5&oh=00_AQXFt26NSqRCzSEM_VzRqrtr-T6EI4E8D9T2ipE94Z5LkA&oe=6B409E82&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQOZmMcX8q1VhdTjozrbKpKxK6jBIZhHpsUCKyfXPMOVcQQVBCeiOn7bPY7rOJlgOyCzYzsbQfAwtYv98a5Hrr9WezoTm4npsCLFG5drQpS5bC6iIApKqz8WsMT6vEBOgyO13aGq-lOwkZRIURnWnG3qj3PCNFM1EBpjjA.jpg/zurich-polyterasse-ethz-thumb.jpg?_nc_gid=DGal66bqdMaMFhcu4zvdYw&_nc_oc=Adq1t91C_2WdKFcqJCPp7V-Gv8TDCtxcjLgqgEhfrZRo316MZnuPCgsoa-u-b1svrSM&ccb=10-5&oh=00_AQXV_aNLSi0SzoOU58MSxmGgnRJfPCSfVFDpXxw1OoZGNQ&oe=6B40AD69&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "260093980468347",
      "919674422959172",
      "410070121479753"
    ]
  },
  {
    "title": "Opera House, Zurich, Switzerland",
    "latitude": 47.3651,
    "longitude": 8.5469,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPbMmuMFDnfiG6d6r6lvm-zlMPf8rt0BKe9wEG9Ukem5Yycf9GLOU3tFgXkFMoBhYPSr62ZbhSMkzWUdr4Xr1QYabdlZArRylitaywq_ObbKNd6IzsFU1aFp6S7E8Up7L6fMFOI6N9-zfYeZ8cabBPwqb4UOXlLRXo6RHK-gCtnvWZoboPAuw.mp4/zurich-opera-square-sechselaetenplatz-360.mp4?_nc_gid=DGal66bqdMaMFhcu4zvdYw&_nc_oc=AdrEDZVgMyuCNuQjV_MAde9-Ls4LS5302F5nwlcnn-DxE2lqgpJJx6S17VBAXDmlIt8&ccb=10-5&oh=00_AQWjZl-gKx9ixA2jw6mToFYAQHC8cCMBrV3CDyT22K86Fw&oe=6B4098A6&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPUfhN95W2CM0eut8UW2xHjJeqGVIHQlAsE8BvgI18TkNEXGyH8MCE84Y5oglVWoMrvsQUD1Ta9OnfHmcgPj8OCDjrce0J1YtZCtwU4BoKdJzc3nXdfe_KAvQ4GxsMCE8pWGY3DZbdSnh7j6DrsjhJP6VBeEUBalej4qmgXYuJCcdwYj_NspQUo.jpg/zurich-opera-square-sechselaetenplatz-thumb.jpg?_nc_gid=DGal66bqdMaMFhcu4zvdYw&_nc_oc=Adrr5dgq_VUDmWNKZkTFLQcgaPULhT9NnWjsMCBfTFsM5djB5aFW9XbDEsTiokNzEnY&ccb=10-5&oh=00_AQVT1YoJ5Zp0SYlZD9apSvZVsBE9Qc0Nj3uypE1-fXpLBA&oe=6B40B081&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "1100963547603944",
      "845298350684155",
      "276673761878478"
    ]
  },
  {
    "title": "St. Nicholas Church, Prague, Czech Republic",
    "latitude": 50.0881,
    "longitude": 14.4031,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQNIkwpDWQjwbrgVEZ6-b_RfGUJDWq9rhkGL2BjQWQ14g9McLOd6Mm5YRilb8mH1kKCEuRB6YbJ4MQCu0-NA4eU8jkhYdNJMD_VRneUITy-TZIa_uB8SoD5jl7pMM2zps11gWdKx0241NUnChtc3cG5YrSCMhBR_PDu4KA.mp4/prague-st-nicholas-church-360.mp4?_nc_gid=xjfc_ChWczLaYRyzS-8F6A&_nc_oc=Adpb7I0QWPsY18oDF-JJUW2gL72YiRZlni1j84aZJvmuKaRz9uzfGxsh9OXD8FYaNI8&ccb=10-5&oh=00_AQW2aa_Jy84AmZDFSpEpmgPQhm6L1SqqXuYNL-mhNavfJA&oe=6B40A156&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPh0ymh3KT3fEympEGIdlRwtYek046MeBgq_a5N864tC0E5xTDpOnQKiE6D0yr2Y3pvmnGx_O18d-DjjS1jiftkuTKIwyrPSd3KrYib8k_GNqA4BlvU1KOa1AQ8nURPE7vN0Fmq16hwj_Kfja8aB2IVHrp_EJ0Nf3CsQoX_.jpg/prague-st-nicholas-church-thumb.jpg?_nc_gid=xjfc_ChWczLaYRyzS-8F6A&_nc_oc=AdoawhEDHiAh6l4rUzw5pXqLVbRjpUUfCVNCJRd2GUzv8S-bvs7niLli3MakEqELPKI&ccb=10-5&oh=00_AQVwkEqKT7ygw8hLRCEU0o5xuTU6dxapk6HV1iDsFDO9Cg&oe=6B408878&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "1975072066211562",
      "387846787148877",
      "1093923065319755"
    ]
  },
  {
    "title": "Town square, Terezín, Czechia",
    "latitude": 50.511,
    "longitude": 14.1505,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQMYSQtGU6WLQtsa1drXwqaksdS-lzeWTNnyBEGcvNocOOjCZyk1htBxOjVOPIJ2_1Csbz0WImbqQseOv5HV-QeZptSvKZ8_jAbXAipLmbUioV2bAifAtqa4AYwUb2bh3j-nAbf7Twqt1y1bJkjJY7KywRdgEQ.mp4/terezin-town-square-360.mp4?_nc_gid=xjfc_ChWczLaYRyzS-8F6A&_nc_oc=AdorxUpEenAvcNepEPjAcHEN5oh-Lpi5jycHhzVtgIkozu4XtfG-gHL7yfCVWZNDUpw&ccb=10-5&oh=00_AQW7W9xNOzqicLg4p3KpEnDRe4yGnOMkwF3ksfwDEox66g&oe=6B408DA0&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQP3AexOmFcMwFSj4EAEWps_Ckl59BGjwdlauhKdxL22CAk_ztunXDiVHuMWf8aoohSXBEoRDHQqeK8T-sYNLsabe1YZKfqBKl4J9GNMeBX3BVxnXk8gol9VO2tBMoYdaMaGCt6r1Vsgww92KdQ15VIoeTlh8nCO.jpg/terezin-town-square-thumb.jpg?_nc_gid=xjfc_ChWczLaYRyzS-8F6A&_nc_oc=AdpBa7PndsZjtdvTQqVf5ybZi7VIxsq-k0NnPUpEtubzlGzyW3PToDoq9DXwUXdYDiI&ccb=10-5&oh=00_AQVPLNc_VdpWraIetpjs1gAt8CBE6zM_eRHU9ZaPuDPJug&oe=6B4096E3&_nc_sid=4ea22a",
    "playback": "flat",
    "relatedIds": [
      "709836223946839",
      "1031439154766444",
      "7177300105615638"
    ]
  },
  {
    "title": "Eagles' Nests Landscape Park, Poland",
    "latitude": 50.4534,
    "longitude": 19.5522,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQPw7tU4uK9i0JWxh3HXq4IbV9VRrghp7BKBg3KX8DECX7kKM0ciCpgJhvE8VsyCd_NJtaWnQ1NR67JVbhdBvUW2fq6ByuDU9QySo-HMIVVTs5PTHNAijuec_NfKdv-xxOSqTpfnIBpRdOnlk27mYPtAHEX6x3uJYQSyArZi65xcMz2nrw.mp4/podzamcze-eagles-nest-landscape-park-1.mp4?_nc_gid=xjfc_ChWczLaYRyzS-8F6A&_nc_oc=AdqjnX7yH_Q6xcoBkxmtjQhOXgwuCGDTzw8qFHfzHYVxRfSxXupE6EM-2rcyR3xqKJo&ccb=10-5&oh=00_AQXIwaMRFVxJga9FjiPpxeZFvIPB9Rpw159FXeJuhY5lOA&oe=6B40B38C&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQNVSNDxOG43YkZjCpg7O-XGLCWNc1sFMVNfB2z-OIL4EvXWL9zZnbs6Mh6iBNq9Zinu8jdoVXFpDSQKbk30NHXEMTtaywsFeCwUEHql2bGXqWL8RkWZyJpz28l8ldasfO9ihCxXlAUDPpZpW5_2mOhD63aHLEQWS4iNGUGN2xVIIMiZh9DqCnU.jpg/podzamcze-eagles-nest-landscape-park-thumb.jpg?_nc_gid=xjfc_ChWczLaYRyzS-8F6A&_nc_oc=AdqKfhIa7NBCjD912o62dslT9oYG3KJyMd_-Qh0GAJLtvFtOCB8iZ9b2Bc4tHv-cWLM&ccb=10-5&oh=00_AQV3lAC7wvRmL-pTMaZfr8y_TwW8c2LQM6A7NwB2Nkq8Mg&oe=6B408C4E&_nc_sid=4ea22a",
    "playback": "flat",
    "relatedIds": [
      "486652699246942",
      "289144646219183",
      "168916141707216"
    ]
  },
  {
    "title": "Bukowa, Kołobrzeg, Poland",
    "latitude": 54.175,
    "longitude": 15.55,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQOJzdGlZBVwJBnHSE0LbXjEYiDdUoahfNw71lh3ghEZTK6VkOVmI2FFsR79N-jAXeJTdvXC90Cr6bm8JR0NIbxwBZUD-BasC8PR221utkqPtG-vz5qs558XuCWrEbsxWEeQVchZIBmK7h6zcPaIlOX40g.mp4/kolobrzeg-bukowa-360.mp4?_nc_gid=xjfc_ChWczLaYRyzS-8F6A&_nc_oc=AdoIr3UwD2KkxLsPsjTCt1V4bxEpdMrIFd3iFcONqTwX7N2pbl4fn1tdYLJOEGI-SXI&ccb=10-5&oh=00_AQVBtSRl7YmQCa9X9eASSypJCFjdsxNEfZ81Dq41GguXRw&oe=6B408E46&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQNtpC6uOE7qpuQZFdGaLnuBILjqaLuyWlpSnV4tYqxUERyd04IIxvp4l32fFw6wOLpuxhmlle16Z6e2SUvlG6-4fZb5DX3_5rJpPHjR0KOyugEGtvCwaTcQFbd-o1to_IwL2-GObKWJuaxBt6xD0ydm-WZI.jpg/kolobrzeg-bukowa-thumb.jpg?_nc_gid=xjfc_ChWczLaYRyzS-8F6A&_nc_oc=Adr_MhZh_5OjQPGuI4D2HeznRKf5RV8L6F5CLA0UNMYK1fa2zKiCRhZkX2RQydbrgJM&ccb=10-5&oh=00_AQWBi30UZGrxWfUeEzbwHKifmUUoYTNpi3ogjR9N9i_OFQ&oe=6B409A5B&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "1318286165673080",
      "917072706120930"
    ]
  },
  {
    "title": "Anckargripsgatan, Malmö, Sweden",
    "latitude": 55.6133,
    "longitude": 12.9923,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQOlMVxqek7yrBJwHmGRFbQXzxhOlj5LQLRYutd2C1Gv-W8PUg5SLQ1YtEznM87U5qHmVNXK-OTEb5LLno6yDVx4bliJjFQcT2yOB-ComAV9G4Jh1Ekg_yowe91oE5GvZWUiA9Wh4eOPuq5ugiz0nvBEL813861W.mp4/malm%C3%B6-anckargripsgatan-1.mp4?_nc_gid=xjfc_ChWczLaYRyzS-8F6A&_nc_oc=Adq8w_-ysaiSDj3RGfhEhAbTuAItL-MP4Y3C5u4J1a2Wcm8oXvfxDE0CW9fdfVgC5Z8&ccb=10-5&oh=00_AQVgVi4n4oOZmlVthHBkP5BIfU7hLT9CRsxXPuFofAcjzQ&oe=6B40BBD2&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQO3k4pUwcH4malj5jYzOprP8n_cA9jJVdWjGHAUUrgy5Sn-Zkm1IsBin71ARwhW_yUXPxCIZM9oj5Sp1asjUh2mp7ALf5_Qt8XgIQArmA-jSCWcvwDhSkL1vez3PyekY0zR7Pz_PeOAlJETV9tzuzLNgkTHf_vPtKSr.jpg/malmo-anckargripsgatan-thumb.jpg?_nc_gid=xjfc_ChWczLaYRyzS-8F6A&_nc_oc=AdomMjE5U8TNT9mEj9X_m2xs6CI-9--Rpn2kQuSfXnyvyWy4HcLuqwuoBO4vbz-jMjo&ccb=10-5&oh=00_AQVv7NjXafXa1eyQMEOyroHwXTBq45pv7nSsr25wTa4ZdQ&oe=6B409D6F&_nc_sid=4ea22a",
    "playback": "flat",
    "relatedIds": [
      "1103963937572509",
      "420607704014746",
      "1553853575177648"
    ]
  },
  {
    "title": "Bjärred Centrum, Bjärred, Sweden",
    "latitude": 55.723,
    "longitude": 13.025,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQN9Z9wVDCy6K8lBH6TxtAOyUhoh2OYAerRUzWMzWMtO7J9aJ4PrrDHbXLp8q9MwVvgQ0XZNTfFP8B-nEmgBcek98PgSG2675NKAxYkXkFz74-GM0LtHLzt7GsTqDUSFASnRFsqsHgKChKNOqzY_hx86YsjRLdXU.mp4/bjaerred-centrum-mall-360.mp4?_nc_gid=xjfc_ChWczLaYRyzS-8F6A&_nc_oc=Adr4Xs4iOtp38ABdYXlS0Wg3kdMMg7T3d_I7OUKrQFhpNv7wuGml9boEx1IcKlxqeU4&ccb=10-5&oh=00_AQVEy9qUiPuhEvn-gzJakcajg9mWoYJ-IDIJ5maU-8nD2Q&oe=6B40ABAA&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQOHHSnkWJRlGb8HWx1n33BasqUAwOOrcTCCGNg-yBUPzl9icKuCVNZt9_gXPsOfJDa9WG-bpcwWv2RLRqiElp2auDPc9j429sS_lXDew50swQKDljDIuGIPLJJv-FP04sA3FVo-p0UUVmsAn5oelHdnWjjcN3lLJj0.jpg/bjaerred-centrum-mall-thumb.jpg?_nc_gid=xjfc_ChWczLaYRyzS-8F6A&_nc_oc=AdoOREbKbhPz66iv8xFzY72VrviZeX8SOibb01gKUOblvGPVivVnmA2CWlWTZYPWnNU&ccb=10-5&oh=00_AQXwfbVtQFCgNQI3GcDrVUgHiddR6vtINHbYJX3aFQ1PqA&oe=6B40BF37&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "1161098548202941",
      "914493280229793",
      "1091472118722978"
    ]
  },
  {
    "title": "Havis Amanda, Helsinki, Finland",
    "latitude": 60.1675,
    "longitude": 24.9509,
    "video": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQP1vl4YplqBPtngVC2HNUNkBjog-hCrH2u7GEzWbVHi0sTzhhJEUW_wHFmr0_pvIVTAedn3Xq1T98_ev8IhCcwFiaUpxcfWIOYD91cJGB7juATdLxAOargs37nqLDBJWU96Mzs9IKon9yUGbjPpf7VASE4lzcDl.mp4/helsinki-havis-amanda-360.mp4?_nc_gid=xjfc_ChWczLaYRyzS-8F6A&_nc_oc=Ado1g8pQs_mJ1FTMotpyWTB7Qh35QSXSZtldQMM4mIn68RcRtxaQBAq4qz-Mv6h4ZPs&ccb=10-5&oh=00_AQXwJHruILB7FEOkzntUxdlSibUGfOZWdbQDd0xPqZzXsg&oe=6B408846&_nc_sid=4ea22a",
    "thumbnail": "https://scontent-ist2-1.xx.fbcdn.net/m1/v/t6/AQOhxx3XmjRzzhf8NLajkwdvLmqa9dXXkACCm-Rq1NNpvvcw9keUckeZBFFeHSZLZEf5MHKu5pYOH8dHHS1-hnUOOiKQNnMlWi4LMCcxIGEfG5XWZlDPGXv0_L3wwU35d8Nq0wRsAlcrV-lR4GagHiUeQzKwlOavpKo.jpg/helsinki-havis-amanda-thumb.jpg?_nc_gid=xjfc_ChWczLaYRyzS-8F6A&_nc_oc=AdolHfVnWmhca814Q5Z70bXpF7a2R46VWuauJ2zuaRrbNOLEo4HAAz5fgMxdByXwxd0&ccb=10-5&oh=00_AQVCnhSCZXq2g5_jSybGak-tvgPK892kipJNFZRNf64cAg&oe=6B40B29C&_nc_sid=4ea22a",
    "playback": "360",
    "relatedIds": [
      "1224799055263676",
      "849762130470138",
      "1033098231905568"
    ]
  }
];

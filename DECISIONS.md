# Decisions
2027-01-01T07:46:45+00:00 T2 decide Booking defaults to honest concept mode; optional BOOKING_ENDPOINT POST and BOOKING_EMAIL mailto need no code changes
2027-01-01T07:46:45+00:00 T3 decide World is procedural with an optional GLTFLoader pipeline via CUSTOM_GLBS and window.__aurelia.loadGLB; no GLB files shipped
2027-01-01T07:46:46+00:00 T4 decide Exiting the tour enters free explore; low quality disables backdrop-filter over the WebGL canvas to cut compositor cost
2027-01-01T07:46:46+00:00 T5 decide Hotel integrated as standalone hotel.html plus homepage #hotel-experience section and footer link; no other studio sections changed
2027-01-01T08:35:19+00:00 T7 decide Low quality uses a fast render path: 0.6x pixel ratio, 30fps cap, 0.5 min clamp, no local point lights, no contact-shadow decals, standard instead of clearcoat materials, no backdrop palms and no MSAA when started on low; medium/high restore full detail
2027-01-01T08:35:19+00:00 T7 decide Door leaves are laid out as (width, height, thickness) in door space for both axes; foliage uses one shared curved blade geometry (arch/droop/fold) anchored at stem/trunk tips, with courtyard palms shortened by height and leaned inward clear of walls/eaves

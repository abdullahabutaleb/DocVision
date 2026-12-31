window.DocVisionData = {
  "classes": [
    "Caption",
    "Footnote",
    "Formula",
    "List-item",
    "Page-footer",
    "Page-header",
    "Picture",
    "Section-header",
    "Table",
    "Text",
    "Title"
  ],
  "counts": {
    "class_order": [
      "Caption",
      "Footnote",
      "Formula",
      "List-item",
      "Page-footer",
      "Page-header",
      "Picture",
      "Section-header",
      "Table",
      "Text",
      "Title"
    ],
    "splits": {
      "train": {
        "pages": 5712,
        "documents": 2967,
        "annotations": [
          1872,
          1870,
          2411,
          26792,
          3554,
          5038,
          4577,
          13452,
          2393,
          48042,
          3215
        ],
        "pages_with_class": [
          1107,
          835,
          602,
          2369,
          3018,
          3247,
          2213,
          3912,
          1555,
          5138,
          1492
        ]
      },
      "validation": {
        "pages": 300,
        "documents": 117,
        "annotations": [
          83,
          16,
          248,
          447,
          160,
          306,
          260,
          400,
          84,
          2079,
          25
        ],
        "pages_with_class": [
          57,
          7,
          61,
          48,
          149,
          204,
          115,
          169,
          61,
          263,
          23
        ]
      },
      "test": {
        "pages": 300,
        "documents": 121,
        "annotations": [
          109,
          8,
          283,
          324,
          146,
          298,
          200,
          364,
          103,
          1801,
          27
        ],
        "pages_with_class": [
          68,
          5,
          66,
          42,
          132,
          186,
          114,
          160,
          75,
          249,
          25
        ],
        "source_note": "aggregate counts computed from the already verified Test-300 labels; raw test images and labels are not packaged"
      }
    }
  },
  "metrics": {
    "Caption": {
      "precision": 0.919803870535577,
      "recall": 0.9470313817515426,
      "AP50": 0.9448606321565632,
      "AP50_95": 0.8464799061777001,
      "support": 109
    },
    "Footnote": {
      "precision": 0.8001587378949556,
      "recall": 0.75,
      "AP50": 0.7978571428571428,
      "AP50_95": 0.7189807692307693,
      "support": 8
    },
    "Formula": {
      "precision": 0.927877664977253,
      "recall": 0.8637534005394517,
      "AP50": 0.9543885331764016,
      "AP50_95": 0.6906816811193381,
      "support": 283
    },
    "List-item": {
      "precision": 0.8313311130870314,
      "recall": 0.9127379666635306,
      "AP50": 0.9422543095462302,
      "AP50_95": 0.8270394513112796,
      "support": 324
    },
    "Page-footer": {
      "precision": 0.983458896823642,
      "recall": 0.8972602739726028,
      "AP50": 0.955241179496694,
      "AP50_95": 0.747122314245962,
      "support": 146
    },
    "Page-header": {
      "precision": 0.895325409890798,
      "recall": 0.9261744966442953,
      "AP50": 0.9517472488492552,
      "AP50_95": 0.7996642811358203,
      "support": 298
    },
    "Picture": {
      "precision": 0.7595094936637319,
      "recall": 0.789544075918564,
      "AP50": 0.8507797870264758,
      "AP50_95": 0.7456617515420353,
      "support": 200
    },
    "Section-header": {
      "precision": 0.9513802656104311,
      "recall": 0.8601228429472016,
      "AP50": 0.9427199196331127,
      "AP50_95": 0.7471449125722647,
      "support": 364
    },
    "Table": {
      "precision": 0.8885096435535104,
      "recall": 0.8737864077669902,
      "AP50": 0.8964258430802771,
      "AP50_95": 0.8199282349474931,
      "support": 103
    },
    "Text": {
      "precision": 0.9383862906619673,
      "recall": 0.9386714312215446,
      "AP50": 0.9756746940367208,
      "AP50_95": 0.9068089574791498,
      "support": 1801
    },
    "Title": {
      "precision": 0.8413656741808488,
      "recall": 0.589469883578399,
      "AP50": 0.6881837950153287,
      "AP50_95": 0.5288534648221297,
      "support": 27
    }
  },
  "history": [
    {
      "epoch": 1.0,
      "train/box_loss": 1.44238,
      "val/box_loss": 1.04853,
      "train/cls_loss": 1.96559,
      "val/cls_loss": 1.39537,
      "train/dfl_loss": 1.2256,
      "val/dfl_loss": 1.09256,
      "metrics/mAP50(B)": 0.48195,
      "metrics/mAP50-95(B)": 0.30604
    },
    {
      "epoch": 2.0,
      "train/box_loss": 1.18617,
      "val/box_loss": 0.90444,
      "train/cls_loss": 1.51424,
      "val/cls_loss": 1.06676,
      "train/dfl_loss": 1.0691,
      "val/dfl_loss": 1.00882,
      "metrics/mAP50(B)": 0.58837,
      "metrics/mAP50-95(B)": 0.40769
    },
    {
      "epoch": 3.0,
      "train/box_loss": 1.09351,
      "val/box_loss": 0.88975,
      "train/cls_loss": 1.3592,
      "val/cls_loss": 0.97531,
      "train/dfl_loss": 1.01797,
      "val/dfl_loss": 0.97506,
      "metrics/mAP50(B)": 0.59098,
      "metrics/mAP50-95(B)": 0.41044
    },
    {
      "epoch": 4.0,
      "train/box_loss": 1.01421,
      "val/box_loss": 0.78645,
      "train/cls_loss": 1.24158,
      "val/cls_loss": 0.92787,
      "train/dfl_loss": 0.98994,
      "val/dfl_loss": 0.95683,
      "metrics/mAP50(B)": 0.65571,
      "metrics/mAP50-95(B)": 0.47815
    },
    {
      "epoch": 5.0,
      "train/box_loss": 0.9877,
      "val/box_loss": 0.76951,
      "train/cls_loss": 1.18814,
      "val/cls_loss": 0.92045,
      "train/dfl_loss": 0.97337,
      "val/dfl_loss": 0.93766,
      "metrics/mAP50(B)": 0.67938,
      "metrics/mAP50-95(B)": 0.48817
    },
    {
      "epoch": 6.0,
      "train/box_loss": 0.94993,
      "val/box_loss": 0.74194,
      "train/cls_loss": 1.13211,
      "val/cls_loss": 0.80461,
      "train/dfl_loss": 0.96576,
      "val/dfl_loss": 0.93213,
      "metrics/mAP50(B)": 0.71862,
      "metrics/mAP50-95(B)": 0.53263
    },
    {
      "epoch": 7.0,
      "train/box_loss": 0.91955,
      "val/box_loss": 0.7141,
      "train/cls_loss": 1.08729,
      "val/cls_loss": 0.814,
      "train/dfl_loss": 0.95184,
      "val/dfl_loss": 0.92113,
      "metrics/mAP50(B)": 0.72885,
      "metrics/mAP50-95(B)": 0.54386
    },
    {
      "epoch": 8.0,
      "train/box_loss": 0.89554,
      "val/box_loss": 0.71993,
      "train/cls_loss": 1.04824,
      "val/cls_loss": 0.82754,
      "train/dfl_loss": 0.94414,
      "val/dfl_loss": 0.91395,
      "metrics/mAP50(B)": 0.71526,
      "metrics/mAP50-95(B)": 0.53506
    },
    {
      "epoch": 9.0,
      "train/box_loss": 0.88153,
      "val/box_loss": 0.71227,
      "train/cls_loss": 1.01493,
      "val/cls_loss": 0.81127,
      "train/dfl_loss": 0.9403,
      "val/dfl_loss": 0.91654,
      "metrics/mAP50(B)": 0.72076,
      "metrics/mAP50-95(B)": 0.54792
    },
    {
      "epoch": 10.0,
      "train/box_loss": 0.85786,
      "val/box_loss": 0.66893,
      "train/cls_loss": 0.98531,
      "val/cls_loss": 0.72254,
      "train/dfl_loss": 0.93178,
      "val/dfl_loss": 0.90259,
      "metrics/mAP50(B)": 0.74555,
      "metrics/mAP50-95(B)": 0.57395
    },
    {
      "epoch": 11.0,
      "train/box_loss": 0.84212,
      "val/box_loss": 0.6607,
      "train/cls_loss": 0.95905,
      "val/cls_loss": 0.71985,
      "train/dfl_loss": 0.92961,
      "val/dfl_loss": 0.901,
      "metrics/mAP50(B)": 0.74574,
      "metrics/mAP50-95(B)": 0.58572
    },
    {
      "epoch": 12.0,
      "train/box_loss": 0.82529,
      "val/box_loss": 0.64894,
      "train/cls_loss": 0.95145,
      "val/cls_loss": 0.72604,
      "train/dfl_loss": 0.92281,
      "val/dfl_loss": 0.88958,
      "metrics/mAP50(B)": 0.75234,
      "metrics/mAP50-95(B)": 0.58907
    },
    {
      "epoch": 13.0,
      "train/box_loss": 0.81188,
      "val/box_loss": 0.60017,
      "train/cls_loss": 0.90544,
      "val/cls_loss": 0.64444,
      "train/dfl_loss": 0.9159,
      "val/dfl_loss": 0.8853,
      "metrics/mAP50(B)": 0.76196,
      "metrics/mAP50-95(B)": 0.61113
    },
    {
      "epoch": 14.0,
      "train/box_loss": 0.80389,
      "val/box_loss": 0.62994,
      "train/cls_loss": 0.89723,
      "val/cls_loss": 0.69244,
      "train/dfl_loss": 0.91804,
      "val/dfl_loss": 0.8938,
      "metrics/mAP50(B)": 0.74955,
      "metrics/mAP50-95(B)": 0.5916
    },
    {
      "epoch": 15.0,
      "train/box_loss": 0.78283,
      "val/box_loss": 0.59657,
      "train/cls_loss": 0.86782,
      "val/cls_loss": 0.63338,
      "train/dfl_loss": 0.9135,
      "val/dfl_loss": 0.88151,
      "metrics/mAP50(B)": 0.78864,
      "metrics/mAP50-95(B)": 0.6361
    },
    {
      "epoch": 16.0,
      "train/box_loss": 0.77545,
      "val/box_loss": 0.59665,
      "train/cls_loss": 0.87927,
      "val/cls_loss": 0.66169,
      "train/dfl_loss": 0.91246,
      "val/dfl_loss": 0.88498,
      "metrics/mAP50(B)": 0.76835,
      "metrics/mAP50-95(B)": 0.61774
    },
    {
      "epoch": 17.0,
      "train/box_loss": 0.76649,
      "val/box_loss": 0.59675,
      "train/cls_loss": 0.84813,
      "val/cls_loss": 0.65748,
      "train/dfl_loss": 0.91016,
      "val/dfl_loss": 0.88233,
      "metrics/mAP50(B)": 0.77637,
      "metrics/mAP50-95(B)": 0.62343
    },
    {
      "epoch": 18.0,
      "train/box_loss": 0.76497,
      "val/box_loss": 0.58233,
      "train/cls_loss": 0.85038,
      "val/cls_loss": 0.61038,
      "train/dfl_loss": 0.90647,
      "val/dfl_loss": 0.87156,
      "metrics/mAP50(B)": 0.78251,
      "metrics/mAP50-95(B)": 0.63026
    },
    {
      "epoch": 19.0,
      "train/box_loss": 0.75341,
      "val/box_loss": 0.57104,
      "train/cls_loss": 0.84301,
      "val/cls_loss": 0.6185,
      "train/dfl_loss": 0.90372,
      "val/dfl_loss": 0.87429,
      "metrics/mAP50(B)": 0.80327,
      "metrics/mAP50-95(B)": 0.65492
    },
    {
      "epoch": 20.0,
      "train/box_loss": 0.74001,
      "val/box_loss": 0.56832,
      "train/cls_loss": 0.82293,
      "val/cls_loss": 0.59587,
      "train/dfl_loss": 0.90309,
      "val/dfl_loss": 0.87614,
      "metrics/mAP50(B)": 0.79776,
      "metrics/mAP50-95(B)": 0.64636
    },
    {
      "epoch": 21.0,
      "train/box_loss": 0.73121,
      "val/box_loss": 0.5768,
      "train/cls_loss": 0.80376,
      "val/cls_loss": 0.60987,
      "train/dfl_loss": 0.90078,
      "val/dfl_loss": 0.8756,
      "metrics/mAP50(B)": 0.7939,
      "metrics/mAP50-95(B)": 0.64283
    },
    {
      "epoch": 22.0,
      "train/box_loss": 0.72356,
      "val/box_loss": 0.55192,
      "train/cls_loss": 0.80051,
      "val/cls_loss": 0.60852,
      "train/dfl_loss": 0.89835,
      "val/dfl_loss": 0.87024,
      "metrics/mAP50(B)": 0.7977,
      "metrics/mAP50-95(B)": 0.65251
    },
    {
      "epoch": 23.0,
      "train/box_loss": 0.71568,
      "val/box_loss": 0.54962,
      "train/cls_loss": 0.79211,
      "val/cls_loss": 0.61666,
      "train/dfl_loss": 0.89715,
      "val/dfl_loss": 0.87008,
      "metrics/mAP50(B)": 0.79559,
      "metrics/mAP50-95(B)": 0.65569
    },
    {
      "epoch": 24.0,
      "train/box_loss": 0.71099,
      "val/box_loss": 0.54438,
      "train/cls_loss": 0.77669,
      "val/cls_loss": 0.5825,
      "train/dfl_loss": 0.89621,
      "val/dfl_loss": 0.86908,
      "metrics/mAP50(B)": 0.8107,
      "metrics/mAP50-95(B)": 0.66182
    },
    {
      "epoch": 25.0,
      "train/box_loss": 0.7015,
      "val/box_loss": 0.53707,
      "train/cls_loss": 0.76087,
      "val/cls_loss": 0.59776,
      "train/dfl_loss": 0.89144,
      "val/dfl_loss": 0.86636,
      "metrics/mAP50(B)": 0.79813,
      "metrics/mAP50-95(B)": 0.6536
    },
    {
      "epoch": 26.0,
      "train/box_loss": 0.68814,
      "val/box_loss": 0.52013,
      "train/cls_loss": 0.74833,
      "val/cls_loss": 0.54461,
      "train/dfl_loss": 0.88952,
      "val/dfl_loss": 0.86108,
      "metrics/mAP50(B)": 0.80511,
      "metrics/mAP50-95(B)": 0.67037
    },
    {
      "epoch": 27.0,
      "train/box_loss": 0.69824,
      "val/box_loss": 0.53307,
      "train/cls_loss": 0.77496,
      "val/cls_loss": 0.58438,
      "train/dfl_loss": 0.89571,
      "val/dfl_loss": 0.86424,
      "metrics/mAP50(B)": 0.7978,
      "metrics/mAP50-95(B)": 0.65833
    },
    {
      "epoch": 28.0,
      "train/box_loss": 0.67835,
      "val/box_loss": 0.52557,
      "train/cls_loss": 0.73024,
      "val/cls_loss": 0.54671,
      "train/dfl_loss": 0.88743,
      "val/dfl_loss": 0.87178,
      "metrics/mAP50(B)": 0.79678,
      "metrics/mAP50-95(B)": 0.65691
    },
    {
      "epoch": 29.0,
      "train/box_loss": 0.6834,
      "val/box_loss": 0.53323,
      "train/cls_loss": 0.73537,
      "val/cls_loss": 0.5826,
      "train/dfl_loss": 0.8866,
      "val/dfl_loss": 0.8627,
      "metrics/mAP50(B)": 0.80925,
      "metrics/mAP50-95(B)": 0.65967
    },
    {
      "epoch": 30.0,
      "train/box_loss": 0.67686,
      "val/box_loss": 0.51705,
      "train/cls_loss": 0.73405,
      "val/cls_loss": 0.52891,
      "train/dfl_loss": 0.88629,
      "val/dfl_loss": 0.85741,
      "metrics/mAP50(B)": 0.82178,
      "metrics/mAP50-95(B)": 0.67678
    },
    {
      "epoch": 31.0,
      "train/box_loss": 0.6692,
      "val/box_loss": 0.50692,
      "train/cls_loss": 0.71526,
      "val/cls_loss": 0.51806,
      "train/dfl_loss": 0.8811,
      "val/dfl_loss": 0.85769,
      "metrics/mAP50(B)": 0.84288,
      "metrics/mAP50-95(B)": 0.70227
    },
    {
      "epoch": 32.0,
      "train/box_loss": 0.6616,
      "val/box_loss": 0.49411,
      "train/cls_loss": 0.70403,
      "val/cls_loss": 0.5196,
      "train/dfl_loss": 0.87996,
      "val/dfl_loss": 0.85818,
      "metrics/mAP50(B)": 0.83576,
      "metrics/mAP50-95(B)": 0.70187
    },
    {
      "epoch": 33.0,
      "train/box_loss": 0.65038,
      "val/box_loss": 0.50353,
      "train/cls_loss": 0.70149,
      "val/cls_loss": 0.53377,
      "train/dfl_loss": 0.88062,
      "val/dfl_loss": 0.85541,
      "metrics/mAP50(B)": 0.84153,
      "metrics/mAP50-95(B)": 0.69077
    },
    {
      "epoch": 34.0,
      "train/box_loss": 0.64823,
      "val/box_loss": 0.50543,
      "train/cls_loss": 0.69356,
      "val/cls_loss": 0.52811,
      "train/dfl_loss": 0.88148,
      "val/dfl_loss": 0.85842,
      "metrics/mAP50(B)": 0.84026,
      "metrics/mAP50-95(B)": 0.70511
    },
    {
      "epoch": 35.0,
      "train/box_loss": 0.64562,
      "val/box_loss": 0.49165,
      "train/cls_loss": 0.68531,
      "val/cls_loss": 0.50567,
      "train/dfl_loss": 0.87881,
      "val/dfl_loss": 0.85521,
      "metrics/mAP50(B)": 0.82466,
      "metrics/mAP50-95(B)": 0.69866
    },
    {
      "epoch": 36.0,
      "train/box_loss": 0.63686,
      "val/box_loss": 0.49613,
      "train/cls_loss": 0.68159,
      "val/cls_loss": 0.52135,
      "train/dfl_loss": 0.87684,
      "val/dfl_loss": 0.85491,
      "metrics/mAP50(B)": 0.83254,
      "metrics/mAP50-95(B)": 0.69534
    },
    {
      "epoch": 37.0,
      "train/box_loss": 0.62657,
      "val/box_loss": 0.48832,
      "train/cls_loss": 0.67677,
      "val/cls_loss": 0.50967,
      "train/dfl_loss": 0.87712,
      "val/dfl_loss": 0.85611,
      "metrics/mAP50(B)": 0.83511,
      "metrics/mAP50-95(B)": 0.69911
    },
    {
      "epoch": 38.0,
      "train/box_loss": 0.61873,
      "val/box_loss": 0.4873,
      "train/cls_loss": 0.65669,
      "val/cls_loss": 0.50501,
      "train/dfl_loss": 0.87332,
      "val/dfl_loss": 0.8543,
      "metrics/mAP50(B)": 0.82583,
      "metrics/mAP50-95(B)": 0.69791
    },
    {
      "epoch": 39.0,
      "train/box_loss": 0.61723,
      "val/box_loss": 0.48348,
      "train/cls_loss": 0.65877,
      "val/cls_loss": 0.49013,
      "train/dfl_loss": 0.87212,
      "val/dfl_loss": 0.85208,
      "metrics/mAP50(B)": 0.84179,
      "metrics/mAP50-95(B)": 0.70475
    },
    {
      "epoch": 40.0,
      "train/box_loss": 0.60941,
      "val/box_loss": 0.47271,
      "train/cls_loss": 0.64018,
      "val/cls_loss": 0.48927,
      "train/dfl_loss": 0.87102,
      "val/dfl_loss": 0.85067,
      "metrics/mAP50(B)": 0.83859,
      "metrics/mAP50-95(B)": 0.70841
    },
    {
      "epoch": 41.0,
      "train/box_loss": 0.64747,
      "val/box_loss": 0.48599,
      "train/cls_loss": 0.60975,
      "val/cls_loss": 0.49801,
      "train/dfl_loss": 0.84513,
      "val/dfl_loss": 0.85474,
      "metrics/mAP50(B)": 0.83011,
      "metrics/mAP50-95(B)": 0.69693
    },
    {
      "epoch": 42.0,
      "train/box_loss": 0.63749,
      "val/box_loss": 0.47918,
      "train/cls_loss": 0.60316,
      "val/cls_loss": 0.48618,
      "train/dfl_loss": 0.84624,
      "val/dfl_loss": 0.85057,
      "metrics/mAP50(B)": 0.8321,
      "metrics/mAP50-95(B)": 0.7032
    },
    {
      "epoch": 43.0,
      "train/box_loss": 0.61986,
      "val/box_loss": 0.48692,
      "train/cls_loss": 0.59874,
      "val/cls_loss": 0.48188,
      "train/dfl_loss": 0.84006,
      "val/dfl_loss": 0.85417,
      "metrics/mAP50(B)": 0.83982,
      "metrics/mAP50-95(B)": 0.70389
    },
    {
      "epoch": 44.0,
      "train/box_loss": 0.61683,
      "val/box_loss": 0.4679,
      "train/cls_loss": 0.58082,
      "val/cls_loss": 0.4718,
      "train/dfl_loss": 0.83725,
      "val/dfl_loss": 0.85154,
      "metrics/mAP50(B)": 0.84375,
      "metrics/mAP50-95(B)": 0.71378
    },
    {
      "epoch": 45.0,
      "train/box_loss": 0.60384,
      "val/box_loss": 0.47256,
      "train/cls_loss": 0.56371,
      "val/cls_loss": 0.46396,
      "train/dfl_loss": 0.83519,
      "val/dfl_loss": 0.85127,
      "metrics/mAP50(B)": 0.84011,
      "metrics/mAP50-95(B)": 0.71398
    },
    {
      "epoch": 46.0,
      "train/box_loss": 0.58868,
      "val/box_loss": 0.46656,
      "train/cls_loss": 0.54462,
      "val/cls_loss": 0.46811,
      "train/dfl_loss": 0.83341,
      "val/dfl_loss": 0.85221,
      "metrics/mAP50(B)": 0.84435,
      "metrics/mAP50-95(B)": 0.72313
    },
    {
      "epoch": 47.0,
      "train/box_loss": 0.58997,
      "val/box_loss": 0.47273,
      "train/cls_loss": 0.54229,
      "val/cls_loss": 0.46786,
      "train/dfl_loss": 0.83093,
      "val/dfl_loss": 0.85207,
      "metrics/mAP50(B)": 0.8337,
      "metrics/mAP50-95(B)": 0.71362
    },
    {
      "epoch": 48.0,
      "train/box_loss": 0.58159,
      "val/box_loss": 0.4664,
      "train/cls_loss": 0.53246,
      "val/cls_loss": 0.46317,
      "train/dfl_loss": 0.83114,
      "val/dfl_loss": 0.84999,
      "metrics/mAP50(B)": 0.84665,
      "metrics/mAP50-95(B)": 0.71778
    },
    {
      "epoch": 49.0,
      "train/box_loss": 0.57514,
      "val/box_loss": 0.46755,
      "train/cls_loss": 0.52473,
      "val/cls_loss": 0.4665,
      "train/dfl_loss": 0.82976,
      "val/dfl_loss": 0.8493,
      "metrics/mAP50(B)": 0.85052,
      "metrics/mAP50-95(B)": 0.72434
    },
    {
      "epoch": 50.0,
      "train/box_loss": 0.56471,
      "val/box_loss": 0.4775,
      "train/cls_loss": 0.50913,
      "val/cls_loss": 0.46252,
      "train/dfl_loss": 0.82431,
      "val/dfl_loss": 0.85073,
      "metrics/mAP50(B)": 0.85042,
      "metrics/mAP50-95(B)": 0.72153
    }
  ],
  "demos": [
    {
      "id": "financial_report",
      "title": "Financial Report",
      "png": "financial_report.png",
      "width": 1654,
      "height": 2339,
      "sha256_png": "e225728ddadc18d3989c7e451fc754761d9514002389ddc27fb6f8af6adaf335"
    },
    {
      "id": "scientific_paper",
      "title": "Scientific Paper",
      "png": "scientific_paper.png",
      "width": 1654,
      "height": 2339,
      "sha256_png": "a1baa3a92f4ecd11f229ef695eef2f8424e09a714080786ec6f25e7ec10ade61"
    },
    {
      "id": "technology_magazine",
      "title": "Technology Magazine",
      "png": "technology_magazine.png",
      "width": 1654,
      "height": 2339,
      "sha256_png": "09510f7c05d80a89cee372048eea11c5e450109a72266056d99df36281fc691a"
    },
    {
      "id": "legal_document",
      "title": "Legal Document",
      "png": "legal_document.png",
      "width": 1654,
      "height": 2339,
      "sha256_png": "2ef5f8258c345f1e289d9f6e5571f559ada9e4eb9e48471e54bbda700f324fa0"
    },
    {
      "id": "user_manual",
      "title": "User Manual",
      "png": "user_manual.png",
      "width": 1654,
      "height": 2339,
      "sha256_png": "9aac1da8b341b9ca87bb085d25aeaed52d03830712e190faadcdd54c819f907d"
    },
    {
      "id": "university_document",
      "title": "University Document",
      "png": "university_document.png",
      "width": 1654,
      "height": 2339,
      "sha256_png": "c966f2956725c3d7625b5de1405315bfcf3bed6e1a91c5069064a13cb8b2c6ec"
    }
  ],
  "cases": [
    {
      "image": "01_incorrect_class_prediction_f8c907eb3b23.png",
      "width": 2108,
      "height": 1181,
      "description": "Text predicted over a List-item region",
      "truth": "case-01-truth.png",
      "prediction": "case-01-prediction.png",
      "cropWidth": 215,
      "cropHeight": 374,
      "explanation": "High-confidence Text predictions overlap List-item ground truth regions; the predicted class is wrong despite strong spatial overlap.",
      "cropBounds": [
        154,
        419,
        369,
        793
      ]
    },
    {
      "image": "02_poor_localization_13dc6c907aa0.png",
      "width": 2108,
      "height": 1181,
      "description": "Table and Picture regions with poor overlap",
      "truth": "case-02-truth.png",
      "prediction": "case-02-prediction.png",
      "cropWidth": 507,
      "cropHeight": 727,
      "explanation": "Several Table and Picture predictions exist but their same-class IoU is below 0.50; the page also has unmatched ground-truth boxes.",
      "cropBounds": [
        515,
        63,
        1022,
        790
      ]
    },
    {
      "image": "03_duplicate_detections_3e9e3bd34b6a.png",
      "width": 2108,
      "height": 1181,
      "description": "Duplicate boxes around a Formula",
      "truth": "case-03-truth.png",
      "prediction": "case-03-prediction.png",
      "cropWidth": 501,
      "cropHeight": 145,
      "explanation": "Multiple Formula predictions overlap an already matched Formula region, so they are counted as duplicate false positives.",
      "cropBounds": [
        44,
        724,
        545,
        869
      ]
    },
    {
      "image": "04_false_detection_and_miss_092861e24f25.png",
      "width": 2108,
      "height": 1181,
      "description": "False detections and a missed Title",
      "truth": "case-04-truth.png",
      "prediction": "case-04-prediction.png",
      "cropWidth": 361,
      "cropHeight": 153,
      "explanation": "The page has high-confidence predictions with no qualifying ground-truth match and a Title ground-truth object whose saved prediction stayed below the diagnostic confidence threshold.",
      "cropBounds": [
        23,
        444,
        384,
        597
      ]
    },
    {
      "image": "05_missed_detections_55daf121f578.png",
      "width": 2108,
      "height": 1181,
      "description": "Missed Section-header and Picture regions",
      "truth": "case-05-truth.png",
      "prediction": "case-05-prediction.png",
      "cropWidth": 366,
      "cropHeight": 124,
      "explanation": "Two ground-truth objects (Section-header and Picture) have no qualifying match at confidence >= 0.25; only low-confidence evidence is available.",
      "cropBounds": [
        27,
        94,
        393,
        218
      ]
    },
    {
      "image": "06_title_localization_46bb267d1422.png",
      "width": 2108,
      "height": 1181,
      "description": "Title localization below IoU 0.50",
      "truth": "case-06-truth.png",
      "prediction": "case-06-prediction.png",
      "cropWidth": 845,
      "cropHeight": 531,
      "explanation": "Title predictions are present but their IoU values remain below 0.50, and one Title ground-truth object is unmatched.",
      "cropBounds": [
        116,
        0,
        961,
        531
      ]
    },
    {
      "image": "07_footnote_classification_6600f397f35e.png",
      "width": 2108,
      "height": 1181,
      "description": "Footnote confused with Text",
      "truth": "case-07-truth.png",
      "prediction": "case-07-prediction.png",
      "cropWidth": 869,
      "cropHeight": 309,
      "explanation": "A Footnote prediction overlaps a different-class ground-truth region at high IoU, so it is a class error under the approved protocol.",
      "cropBounds": [
        78,
        241,
        947,
        550
      ]
    }
  ],
  "experiments": [
    {
      "name": "B01",
      "map50": 0.721332
    },
    {
      "name": "E02",
      "map50": 0.7572
    },
    {
      "name": "E03",
      "map50": 0.7872549999999999
    },
    {
      "name": "E04",
      "map50": 0.7898869999999999
    },
    {
      "name": "E05",
      "map50": 0.850555315374477
    }
  ],
  "evaluation": {
    "validation": 0.850555315374477,
    "test": 0.9000120986249275
  },
  "matrix": {
    "width": 3000,
    "height": 2250
  }
};

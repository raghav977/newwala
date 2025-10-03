const getAcceptedBidsForAdmin = async (req, res) => {
  try {
    const acceptedBids = await Bid.findAll({
      where: { status: "accepted" },
      include: [
        {
          model: Booking,
          attributes: ["id", "status", "createdAt", "serviceScheduleId", "serviceProviderServiceId", "packageId"],
          include: [
            {
              model: User,
              attributes: ["id", "name", "email", "phone_number"]
            },
            {
              model: ServiceSchedules,
              attributes: ["id", "day_of_week", "start_time", "end_time"]
            },
            {
              model: Package,
              attributes: ["id", "name", "price"]
            },
            {
              model: ServiceProviderServices,
              attributes: ["id", "serviceProviderId"],
              include: [
                {
                  model: User, // the service provider's user info
                  attributes: ["id", "name", "email", "phone_number"]
                },
                {
                  model: Service,
                  attributes: ["id", "name"]
                }
              ]
            }
          ]
        },
        {
          model: User,
          attributes: ["id", "name", "email", "phone_number"] // who placed the bid
        }
      ],
      order: [["createdAt", "DESC"]]
    });

    res.json({
      status: "success",
      code: 200,
      message: "Accepted bids with full details fetched",
      data: acceptedBids
    });
  } catch (err) {
    console.error("this is err",err);
    res.status(500).json({ status: "error", message: "Failed to fetch accepted bids" });
  }
};
